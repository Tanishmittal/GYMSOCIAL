-- Keep billing and private notes separate from the public subscriber roster.
ALTER TABLE public.gym_membership_details
  ADD COLUMN billed_amount numeric,
  ALTER COLUMN amount_paid TYPE numeric USING round(amount_paid::numeric, 2);

ALTER TABLE public.gym_membership_payments
  ALTER COLUMN amount TYPE numeric USING round(amount::numeric, 2);

UPDATE public.gym_membership_details AS d
SET billed_amount = GREATEST(COALESCE(round(m.plan_price::numeric, 2), 0), d.amount_paid)
FROM public.gym_members AS m
WHERE m.id = d.membership_id;

CREATE TABLE public.gym_membership_notes (
  membership_id uuid PRIMARY KEY REFERENCES public.gym_members(id) ON DELETE CASCADE,
  notes text NOT NULL
);

CREATE TABLE public.gym_membership_payment_notes (
  payment_id uuid PRIMARY KEY REFERENCES public.gym_membership_payments(id) ON DELETE CASCADE,
  notes text NOT NULL
);

ALTER TABLE public.gym_membership_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_membership_payment_notes ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.gym_membership_notes, public.gym_membership_payment_notes TO authenticated;
GRANT INSERT, UPDATE ON public.gym_membership_notes TO authenticated;

CREATE POLICY "Owners manage membership notes"
  ON public.gym_membership_notes FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
    WHERE m.id = gym_membership_notes.membership_id AND g.owner_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
    WHERE m.id = gym_membership_notes.membership_id AND g.owner_id = auth.uid()
  ));

CREATE POLICY "Owners read payment notes"
  ON public.gym_membership_payment_notes FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.gym_membership_payments p JOIN public.gyms g ON g.id = p.gym_id
    WHERE p.id = gym_membership_payment_notes.payment_id AND g.owner_id = auth.uid()
  ));

INSERT INTO public.gym_membership_notes (membership_id, notes)
SELECT membership_id, notes FROM public.gym_membership_details WHERE notes IS NOT NULL;

INSERT INTO public.gym_membership_payment_notes (payment_id, notes)
SELECT id, notes FROM public.gym_membership_payments WHERE notes IS NOT NULL;

ALTER TABLE public.gym_membership_details DROP COLUMN notes;
ALTER TABLE public.gym_membership_payments
  DROP COLUMN notes,
  ADD COLUMN request_key text,
  ADD CONSTRAINT gym_membership_payment_request_unique UNIQUE (membership_id, request_key);

CREATE FUNCTION public.gym_membership_plan_duration(period text)
RETURNS interval LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE
    WHEN lower(period) ~ 'year|annual' THEN interval '1 year'
    WHEN lower(period) ~ 'quarter|3 month' THEN interval '3 months'
    WHEN lower(period) ~ '6 month|half' THEN interval '6 months'
    WHEN lower(period) LIKE '%week%' THEN interval '7 days'
    WHEN lower(period) ~ 'day|session|pass' THEN interval '1 day'
    ELSE interval '1 month'
  END
$$;

REVOKE ALL ON FUNCTION public.gym_membership_plan_duration(text) FROM PUBLIC;

-- The catalog is authoritative, so only gym owners may write its plans.
DROP POLICY IF EXISTS "Authenticated users can add gym plans" ON public.gym_plans;

-- A request may select a catalog plan. Only the gym's catalog sets the terms.
CREATE FUNCTION public.set_requested_gym_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  catalog_plan public.gym_plans%ROWTYPE;
  metadata jsonb;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    NEW.role := 'member';
    NEW.start_date := NULL;
    NEW.end_date := NULL;
  END IF;

  IF TG_OP = 'UPDATE' AND auth.uid() = OLD.user_id AND NOT EXISTS (
    SELECT 1 FROM public.gyms WHERE id = OLD.gym_id AND owner_id = auth.uid()
  ) THEN
    IF NEW.gym_id IS DISTINCT FROM OLD.gym_id OR NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'The gym and membership cannot change';
    END IF;
    NEW.role := OLD.role;
    NEW.created_at := OLD.created_at;
    NEW.start_date := OLD.start_date;
    NEW.end_date := OLD.end_date;
    IF NEW.status = 'cancelled' THEN
      NEW.plan_id := OLD.plan_id;
      NEW.plan_name := OLD.plan_name;
      NEW.plan_price := OLD.plan_price;
      NEW.plan_currency := OLD.plan_currency;
      NEW.plan_period := OLD.plan_period;
    END IF;
  END IF;

  IF NEW.status = 'pending'
     OR (TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'active') THEN
    IF NEW.plan_id IS NOT NULL THEN
      SELECT * INTO catalog_plan FROM public.gym_plans
      WHERE id = NEW.plan_id AND gym_id = NEW.gym_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Choose a plan offered by this gym';
      END IF;

      BEGIN
        metadata := catalog_plan.features::jsonb;
      EXCEPTION WHEN invalid_text_representation THEN
        IF catalog_plan.features !~ E'[,\n\r]' THEN
          metadata := to_jsonb(catalog_plan.features);
        END IF;
      END;

      NEW.plan_name := catalog_plan.name;
      NEW.plan_price := catalog_plan.price;
      NEW.plan_currency := COALESCE(NULLIF(metadata->>'currency', ''), '$');
      NEW.plan_period := COALESCE(NULLIF(metadata->>'period', ''),
        CASE WHEN jsonb_typeof(metadata) = 'string' THEN NULLIF(metadata #>> '{}', '') END, 'month');
    ELSE
      IF TG_OP = 'UPDATE' AND NEW.status = 'active' AND OLD.plan_name IS NOT NULL THEN
        RAISE EXCEPTION 'The requested plan is no longer available';
      END IF;
      NEW.plan_name := NULL;
      NEW.plan_price := NULL;
      NEW.plan_currency := '$';
      NEW.plan_period := 'month';
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'active' THEN
    NEW.start_date := now();
    IF NEW.plan_id IS NOT NULL THEN
      NEW.end_date := NEW.start_date + public.gym_membership_plan_duration(NEW.plan_period);
    ELSE
      NEW.end_date := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_requested_gym_plan() FROM PUBLIC;
CREATE TRIGGER trg_set_requested_gym_plan
  BEFORE INSERT OR UPDATE ON public.gym_members
  FOR EACH ROW EXECUTE FUNCTION public.set_requested_gym_plan();

-- Apply a fee on activation or adjust the current charge when an owner changes the plan.
CREATE FUNCTION public.bill_gym_membership_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  fee numeric := COALESCE(round(NEW.plan_price::numeric, 2), 0);
  previous_fee numeric := 0;
  charge numeric;
BEGIN
  IF NEW.status <> 'active' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status <> 'pending' THEN
    IF NEW.plan_price IS NOT DISTINCT FROM OLD.plan_price THEN RETURN NEW; END IF;
    previous_fee := COALESCE(round(OLD.plan_price::numeric, 2), 0);
  END IF;
  charge := fee - previous_fee;

  INSERT INTO public.gym_membership_details (membership_id, gym_id, user_id, billed_amount, payment_status)
  VALUES (NEW.id, NEW.gym_id, NEW.user_id, fee, CASE WHEN fee > 0 THEN 'unpaid' ELSE 'paid' END)
  ON CONFLICT (membership_id) DO UPDATE SET
    billed_amount = GREATEST(0, COALESCE(gym_membership_details.billed_amount, previous_fee) + charge),
    payment_status = CASE
      WHEN gym_membership_details.amount_paid >= GREATEST(0, COALESCE(gym_membership_details.billed_amount, previous_fee) + charge) THEN 'paid'
      WHEN gym_membership_details.amount_paid > 0 THEN 'partial'
      ELSE 'unpaid'
    END,
    updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.bill_gym_membership_plan() FROM PUBLIC;
CREATE TRIGGER trg_bill_gym_membership_plan
  AFTER INSERT OR UPDATE OF status, plan_price ON public.gym_members
  FOR EACH ROW EXECUTE FUNCTION public.bill_gym_membership_plan();

DROP FUNCTION public.record_gym_membership_payment(uuid, uuid, uuid, double precision, text, text, text, text, timestamptz, timestamptz, boolean);
DROP POLICY "Gym owners can record membership payments" ON public.gym_membership_payments;
DROP POLICY "Gym owners can insert membership details" ON public.gym_membership_details;
DROP POLICY "Gym owners can update membership details" ON public.gym_membership_details;
DROP POLICY "Gym owners can delete membership details" ON public.gym_membership_details;

CREATE FUNCTION public.record_gym_membership_payment(
  p_membership_id uuid, p_amount numeric, p_payment_method text, p_notes text, p_request_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  member public.gym_members%ROWTYPE;
  details public.gym_membership_details%ROWTYPE;
  payment_id uuid;
  billed numeric;
  paid numeric;
  payment_status text;
BEGIN
  SELECT m.* INTO member FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
  WHERE m.id = p_membership_id AND g.owner_id = auth.uid()
  FOR UPDATE OF m;
  IF NOT FOUND THEN RAISE EXCEPTION 'Gym membership not found'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount >= 'Infinity'::numeric OR p_amount = 'NaN'::numeric
     OR p_amount <> round(p_amount, 2) OR NULLIF(btrim(p_request_key), '') IS NULL THEN
    RAISE EXCEPTION 'Enter a valid positive payment amount';
  END IF;

  SELECT * INTO details FROM public.gym_membership_details WHERE membership_id = member.id;
  billed := COALESCE(details.billed_amount, round(member.plan_price::numeric, 2), 0);
  paid := COALESCE(details.amount_paid::numeric, 0);
  payment_status := COALESCE(details.payment_status, 'unpaid');

  INSERT INTO public.gym_membership_payments (
    membership_id, gym_id, user_id, amount, currency, payment_method, recorded_by, request_key
  ) VALUES (
    member.id, member.gym_id, member.user_id, p_amount, COALESCE(member.plan_currency, '$'),
    p_payment_method, auth.uid(), p_request_key
  )
  ON CONFLICT (membership_id, request_key) DO NOTHING
  RETURNING id INTO payment_id;

  IF payment_id IS NOT NULL THEN
    paid := paid + p_amount;
    payment_status := CASE WHEN paid >= billed THEN 'paid' ELSE 'partial' END;
    INSERT INTO public.gym_membership_details (
      membership_id, gym_id, user_id, billed_amount, amount_paid, payment_status, payment_method, last_paid_at
    ) VALUES (
      member.id, member.gym_id, member.user_id, billed, paid, payment_status, p_payment_method, now()
    )
    ON CONFLICT (membership_id) DO UPDATE SET
      billed_amount = EXCLUDED.billed_amount, amount_paid = EXCLUDED.amount_paid,
      payment_status = EXCLUDED.payment_status, payment_method = EXCLUDED.payment_method,
      last_paid_at = EXCLUDED.last_paid_at, updated_at = now();

    IF NULLIF(btrim(p_notes), '') IS NOT NULL THEN
      INSERT INTO public.gym_membership_payment_notes (payment_id, notes)
      VALUES (payment_id, btrim(p_notes));
    END IF;
  END IF;
  RETURN jsonb_build_object('payment_status', payment_status, 'amount_paid', paid, 'billed_amount', billed);
END;
$$;

CREATE FUNCTION public.renew_gym_membership(p_membership_id uuid, p_previous_end timestamptz)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  member public.gym_members%ROWTYPE;
  base_date timestamptz;
  fee numeric;
BEGIN
  SELECT m.* INTO member FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
  WHERE m.id = p_membership_id AND g.owner_id = auth.uid()
  FOR UPDATE OF m;
  IF NOT FOUND THEN RAISE EXCEPTION 'Gym membership not found'; END IF;
  IF member.end_date IS DISTINCT FROM p_previous_end THEN
    RAISE EXCEPTION 'Membership dates changed. Reopen the member before renewing.';
  END IF;
  IF member.status NOT IN ('active', 'expired', 'paused') THEN
    RAISE EXCEPTION 'Only an existing membership can be renewed';
  END IF;

  base_date := GREATEST(member.end_date, now());
  fee := COALESCE(round(member.plan_price::numeric, 2), 0);
  UPDATE public.gym_members SET status = 'active',
    start_date = CASE WHEN member.end_date > now() THEN COALESCE(member.start_date, now()) ELSE base_date END,
    end_date = base_date + public.gym_membership_plan_duration(member.plan_period)
  WHERE id = member.id;

  INSERT INTO public.gym_membership_details (membership_id, gym_id, user_id, billed_amount, payment_status)
  VALUES (member.id, member.gym_id, member.user_id, fee * 2,
    CASE WHEN fee > 0 THEN 'unpaid' ELSE 'paid' END)
  ON CONFLICT (membership_id) DO UPDATE SET
    billed_amount = COALESCE(gym_membership_details.billed_amount, fee) + fee,
    payment_status = CASE
      WHEN gym_membership_details.amount_paid >= COALESCE(gym_membership_details.billed_amount, fee) + fee THEN 'paid'
      WHEN gym_membership_details.amount_paid > 0 THEN 'partial'
      ELSE 'unpaid'
    END,
    updated_at = now();
END;
$$;

-- Add and optionally record the first payment in one transaction.
CREATE FUNCTION public.add_gym_member(
  p_gym_id uuid, p_user_id uuid, p_plan_id uuid, p_start_date timestamptz, p_end_date timestamptz,
  p_paid boolean, p_payment_method text, p_notes text
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  member_id uuid;
  catalog_plan public.gym_plans%ROWTYPE;
  metadata jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.gyms WHERE id = p_gym_id AND owner_id = auth.uid()) THEN
    RAISE EXCEPTION 'Gym not found';
  END IF;
  IF p_plan_id IS NOT NULL THEN
    SELECT * INTO catalog_plan FROM public.gym_plans WHERE id = p_plan_id AND gym_id = p_gym_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Choose a plan offered by this gym'; END IF;
    BEGIN
      metadata := catalog_plan.features::jsonb;
    EXCEPTION WHEN invalid_text_representation THEN
      IF catalog_plan.features !~ E'[,\n\r]' THEN metadata := to_jsonb(catalog_plan.features); END IF;
    END;
  END IF;

  INSERT INTO public.gym_members (
    gym_id, user_id, status, start_date, end_date, plan_id, plan_name, plan_price, plan_currency, plan_period
  ) VALUES (
    p_gym_id, p_user_id, 'active', p_start_date, p_end_date, p_plan_id, catalog_plan.name, catalog_plan.price,
    COALESCE(NULLIF(metadata->>'currency', ''), '$'),
    COALESCE(NULLIF(metadata->>'period', ''),
      CASE WHEN jsonb_typeof(metadata) = 'string' THEN NULLIF(metadata #>> '{}', '') END, 'month')
  )
  ON CONFLICT (gym_id, user_id) DO NOTHING
  RETURNING id INTO member_id;
  IF member_id IS NULL THEN
    RAISE EXCEPTION 'This person already has a membership record. Open it to manage their plan.';
  END IF;

  IF p_paid AND catalog_plan.price > 0 THEN
    PERFORM public.record_gym_membership_payment(
      member_id, round(catalog_plan.price::numeric, 2), p_payment_method, NULL, 'initial-membership-payment'
    );
  END IF;
  IF NULLIF(btrim(p_notes), '') IS NOT NULL THEN
    INSERT INTO public.gym_membership_notes (membership_id, notes) VALUES (member_id, btrim(p_notes));
  END IF;
  RETURN member_id;
END;
$$;

REVOKE ALL ON FUNCTION public.add_gym_member(uuid, uuid, uuid, timestamptz, timestamptz, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_gym_member(uuid, uuid, uuid, timestamptz, timestamptz, boolean, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.record_gym_membership_payment(uuid, numeric, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.renew_gym_membership(uuid, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_gym_membership_payment(uuid, numeric, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.renew_gym_membership(uuid, timestamptz) TO authenticated;

CREATE TRIGGER trg_notify_gym_member_cancelled
  AFTER UPDATE OF status ON public.gym_members
  FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'cancelled')
  EXECUTE FUNCTION public.notify_gym_member_removal();
