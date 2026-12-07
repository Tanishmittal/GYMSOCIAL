ALTER TABLE public.gyms ADD COLUMN membership_timezone text NOT NULL DEFAULT 'Asia/Kolkata';

CREATE FUNCTION public.gym_membership_end(p_start timestamptz, p_period text, p_timezone text)
RETURNS timestamptz LANGUAGE sql SET search_path = ''
AS $$
  SELECT (date_trunc('day', p_start AT TIME ZONE p_timezone)
    + public.gym_membership_plan_duration(p_period)) AT TIME ZONE p_timezone
$$;

CREATE FUNCTION public.check_gym_membership_timezone()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = NEW.membership_timezone) THEN
    RAISE EXCEPTION 'Choose a valid gym time zone';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_check_gym_membership_timezone
  BEFORE INSERT OR UPDATE OF membership_timezone ON public.gyms
  FOR EACH ROW EXECUTE FUNCTION public.check_gym_membership_timezone();

-- Existing expiry timestamps are displayed as inclusive dates. Leave midnight boundaries intact.
UPDATE public.gym_members m
SET end_date = (date_trunc('day', m.end_date AT TIME ZONE g.membership_timezone) + interval '1 day')
  AT TIME ZONE g.membership_timezone
FROM public.gyms g
WHERE g.id = m.gym_id AND m.end_date > now()
  AND (m.end_date AT TIME ZONE g.membership_timezone)::time <> time '00:00';

CREATE FUNCTION public.set_gym_membership_calendar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE gym_timezone text;
BEGIN
  IF NEW.status = 'active' AND NEW.end_date IS NOT NULL
    AND (TG_OP = 'INSERT' OR OLD.status = 'pending') THEN
    SELECT membership_timezone INTO gym_timezone FROM public.gyms WHERE id = NEW.gym_id;
    NEW.end_date := public.gym_membership_end(NEW.start_date, NEW.plan_period, gym_timezone);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_set_z_membership_calendar
  BEFORE INSERT OR UPDATE ON public.gym_members
  FOR EACH ROW EXECUTE FUNCTION public.set_gym_membership_calendar();

-- One row per scheduled renewal, with its own immutable plan snapshot and payment allocation.
CREATE TABLE public.gym_membership_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL REFERENCES public.gym_members(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.gym_plans(id) ON DELETE SET NULL,
  plan_name text,
  price numeric NOT NULL CHECK (price >= 0),
  currency text NOT NULL,
  period text NOT NULL,
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL CHECK (end_date > start_date),
  amount_paid numeric NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  cancelled_at timestamptz
);
CREATE UNIQUE INDEX gym_membership_terms_open_start ON public.gym_membership_terms (membership_id, start_date)
WHERE cancelled_at IS NULL;
ALTER TABLE public.gym_membership_terms ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.gym_membership_terms TO authenticated;
CREATE POLICY "Members and owners read membership terms" ON public.gym_membership_terms FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
  WHERE m.id = gym_membership_terms.membership_id AND (m.user_id = auth.uid() OR g.owner_id = auth.uid())
));
ALTER TABLE public.gym_membership_payments
  ADD COLUMN term_id uuid REFERENCES public.gym_membership_terms(id) ON DELETE SET NULL;

DROP POLICY IF EXISTS "Anyone can view active members or owners view all" ON public.gym_members;
DROP POLICY IF EXISTS "Anyone can view active members" ON public.gym_members;
CREATE POLICY "Members read their own memberships" ON public.gym_members FOR SELECT USING (user_id = auth.uid());

CREATE FUNCTION public.get_gym_active_roster(p_gym_id uuid)
RETURNS TABLE (id uuid, user_id uuid, full_name text, username text, avatar_url text, is_verified boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT m.id, p.id, p.full_name, p.username, p.avatar_url, p.is_verified
  FROM public.gym_members m JOIN public.profiles p ON p.id = m.user_id
  WHERE m.gym_id = p_gym_id AND m.role = 'member' AND m.status = 'active'
    AND COALESCE(m.start_date, '-infinity'::timestamptz) <= now()
    AND (m.end_date IS NULL OR m.end_date > now() OR EXISTS (
      SELECT 1 FROM public.gym_membership_terms t WHERE t.membership_id = m.id
        AND t.cancelled_at IS NULL
        AND t.start_date >= COALESCE(m.start_date, '-infinity'::timestamptz)
        AND t.start_date <= now() AND t.end_date > now()
    ))
  ORDER BY m.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.get_gym_active_roster(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_gym_active_roster(uuid) TO anon, authenticated;

CREATE FUNCTION public.schedule_gym_membership_term(
  p_membership_id uuid, p_plan_id uuid, p_preview boolean, p_expected jsonb DEFAULT NULL
)
RETURNS public.gym_membership_terms
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  member public.gym_members%ROWTYPE;
  last_term public.gym_membership_terms%ROWTYPE;
  next_term public.gym_membership_terms%ROWTYPE;
  plan public.gym_plans%ROWTYPE;
  metadata jsonb;
  gym_timezone text;
BEGIN
  SELECT m.* INTO member FROM public.gym_members m JOIN public.gyms g ON g.id = m.gym_id
  WHERE m.id = p_membership_id AND g.owner_id = auth.uid() FOR UPDATE OF m;
  IF NOT FOUND THEN RAISE EXCEPTION 'Gym membership not found'; END IF;
  IF member.status NOT IN ('active', 'expired', 'paused') THEN
    RAISE EXCEPTION 'Only an existing membership can be renewed';
  END IF;
  SELECT membership_timezone INTO gym_timezone FROM public.gyms WHERE id = member.gym_id;
  SELECT * INTO last_term FROM public.gym_membership_terms
    WHERE membership_id = member.id AND cancelled_at IS NULL
      AND start_date >= COALESCE(member.start_date, '-infinity'::timestamptz)
    ORDER BY start_date DESC LIMIT 1;
  IF last_term.start_date > now() THEN RAISE EXCEPTION 'A membership term is already scheduled'; END IF;

  next_term.membership_id := member.id;
  next_term.plan_id := CASE WHEN last_term.id IS NOT NULL THEN last_term.plan_id ELSE member.plan_id END;
  next_term.plan_name := COALESCE(last_term.plan_name, member.plan_name);
  next_term.price := COALESCE(last_term.price, round(member.plan_price::numeric, 2), 0);
  next_term.currency := COALESCE(last_term.currency, member.plan_currency, '$');
  next_term.period := COALESCE(last_term.period, member.plan_period, 'month');
  IF p_plan_id IS NOT NULL THEN
    SELECT * INTO plan FROM public.gym_plans WHERE id = p_plan_id AND gym_id = member.gym_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Choose a plan offered by this gym'; END IF;
    BEGIN
      metadata := plan.features::jsonb;
    EXCEPTION WHEN invalid_text_representation THEN
      IF plan.features !~ E'[,\n\r]' THEN metadata := to_jsonb(plan.features); END IF;
    END;
    next_term.plan_id := plan.id;
    next_term.plan_name := plan.name;
    next_term.price := round(plan.price::numeric, 2);
    next_term.currency := COALESCE(NULLIF(metadata->>'currency',''), '$');
    next_term.period := COALESCE(NULLIF(metadata->>'period',''),
      CASE WHEN jsonb_typeof(metadata) = 'string' THEN NULLIF(metadata #>> '{}','') END, 'month');
  END IF;

  next_term.start_date := CASE WHEN member.status = 'expired' THEN now()
    ELSE GREATEST(now(), member.end_date, last_term.end_date) END;
  next_term.end_date := public.gym_membership_end(next_term.start_date, next_term.period, gym_timezone);
  next_term.amount_paid := 0;
  IF p_preview THEN RETURN next_term; END IF;
  IF p_expected IS NOT NULL AND (
    (p_expected->>'price')::numeric IS DISTINCT FROM next_term.price
    OR p_expected->>'currency' IS DISTINCT FROM next_term.currency
    OR p_expected->>'plan_name' IS DISTINCT FROM next_term.plan_name
    OR (p_expected->>'end_date')::timestamptz IS DISTINCT FROM next_term.end_date
    OR ((p_expected->>'start_date')::timestamptz AT TIME ZONE gym_timezone)::date
       IS DISTINCT FROM (next_term.start_date AT TIME ZONE gym_timezone)::date
  ) THEN
    RAISE EXCEPTION 'The plan or dates changed. Open a new preview to confirm.';
  END IF;

  INSERT INTO public.gym_membership_terms (
    membership_id, plan_id, plan_name, price, currency, period, start_date, end_date
  ) VALUES (
    member.id, next_term.plan_id, next_term.plan_name, next_term.price, next_term.currency, next_term.period,
    next_term.start_date, next_term.end_date
  ) RETURNING * INTO next_term;
  IF member.status = 'expired' THEN UPDATE public.gym_members SET status = 'active' WHERE id = member.id; END IF;
  RETURN next_term;
END;
$$;
REVOKE ALL ON FUNCTION public.schedule_gym_membership_term(uuid, uuid, boolean, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.schedule_gym_membership_term(uuid, uuid, boolean, jsonb) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.renew_gym_membership(uuid, timestamptz) FROM authenticated;

-- Block a new request while a scheduled term still gives the current membership access.
CREATE FUNCTION public.protect_gym_membership_term()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = OLD.status AND OLD.status <> 'pending' AND (
    (NEW.plan_id IS DISTINCT FROM OLD.plan_id AND NEW.plan_id IS NOT NULL)
    OR ROW(NEW.plan_name, NEW.plan_price, NEW.plan_currency, NEW.plan_period)
       IS DISTINCT FROM ROW(OLD.plan_name, OLD.plan_price, OLD.plan_currency, OLD.plan_period)
  ) THEN
    RAISE EXCEPTION 'Schedule a new membership term to change the plan';
  END IF;
  IF OLD.status IN ('active', 'paused') AND NEW.status = 'pending' AND EXISTS (
    SELECT 1 FROM public.gym_membership_terms t WHERE t.membership_id = OLD.id
      AND t.cancelled_at IS NULL
      AND t.start_date >= COALESCE(OLD.start_date, '-infinity'::timestamptz) AND t.end_date > now()
  ) THEN
    RAISE EXCEPTION 'Contact the gym to change your current plan';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_protect_gym_membership_term BEFORE UPDATE ON public.gym_members
FOR EACH ROW EXECUTE FUNCTION public.protect_gym_membership_term();

CREATE FUNCTION public.cancel_upcoming_gym_membership_terms()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  UPDATE public.gym_membership_terms SET cancelled_at = now()
  WHERE membership_id = NEW.id AND start_date > now() AND cancelled_at IS NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_cancel_upcoming_gym_membership_terms AFTER UPDATE OF status ON public.gym_members
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'cancelled')
EXECUTE FUNCTION public.cancel_upcoming_gym_membership_terms();

CREATE FUNCTION public.record_gym_term_payment(
  p_term_id uuid, p_amount numeric, p_payment_method text, p_notes text, p_request_key text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  term public.gym_membership_terms%ROWTYPE;
  member public.gym_members%ROWTYPE;
  payment_id uuid;
BEGIN
  SELECT t.* INTO term FROM public.gym_membership_terms t
    JOIN public.gym_members m ON m.id = t.membership_id JOIN public.gyms g ON g.id = m.gym_id
    WHERE t.id = p_term_id AND t.cancelled_at IS NULL AND g.owner_id = auth.uid() FOR UPDATE OF t;
  IF NOT FOUND THEN RAISE EXCEPTION 'Membership term not found'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount >= 'Infinity'::numeric OR p_amount <> round(p_amount, 2)
     OR NULLIF(btrim(p_request_key), '') IS NULL THEN RAISE EXCEPTION 'Enter a valid positive payment amount'; END IF;
  SELECT * INTO member FROM public.gym_members WHERE id = term.membership_id;
  INSERT INTO public.gym_membership_payments (membership_id, gym_id, user_id, term_id, amount, currency, payment_method, recorded_by, request_key)
  VALUES (member.id, member.gym_id, member.user_id, term.id, p_amount, term.currency, p_payment_method, auth.uid(), p_request_key)
  ON CONFLICT (membership_id, request_key) DO NOTHING RETURNING id INTO payment_id;
  IF payment_id IS NOT NULL THEN
    UPDATE public.gym_membership_terms SET amount_paid = amount_paid + p_amount WHERE id = term.id;
    IF NULLIF(btrim(p_notes), '') IS NOT NULL THEN
      INSERT INTO public.gym_membership_payment_notes VALUES (payment_id, btrim(p_notes));
    END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.record_gym_term_payment(uuid, numeric, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_gym_term_payment(uuid, numeric, text, text, text) TO authenticated;

CREATE FUNCTION public.enroll_gym_member(
  p_gym_id uuid, p_user_id uuid, p_plan_id uuid, p_amount numeric, p_payment_method text, p_notes text
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  new_id uuid;
  plan_price numeric;
BEGIN
  IF p_amount IS NULL OR p_amount < 0 OR p_amount >= 'Infinity'::numeric OR p_amount <> round(p_amount, 2) THEN
    RAISE EXCEPTION 'Enter a valid payment amount';
  END IF;
  new_id := public.add_gym_member(p_gym_id, p_user_id, p_plan_id, now(), now(), false, p_payment_method, p_notes);
  IF p_amount > 0 THEN
    SELECT round(m.plan_price::numeric, 2) INTO plan_price FROM public.gym_members m WHERE m.id = new_id;
    IF p_amount > COALESCE(plan_price, 0) THEN RAISE EXCEPTION 'Payment exceeds the plan price'; END IF;
    PERFORM public.record_gym_membership_payment(new_id, p_amount, p_payment_method, NULL, 'initial-membership-payment');
  END IF;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.enroll_gym_member(uuid, uuid, uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enroll_gym_member(uuid, uuid, uuid, numeric, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.add_gym_member(uuid, uuid, uuid, timestamptz, timestamptz, boolean, text, text) FROM authenticated;
