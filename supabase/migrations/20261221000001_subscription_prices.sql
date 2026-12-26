CREATE OR REPLACE FUNCTION public.set_requested_gym_plan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  catalog_plan public.gym_plans%ROWTYPE;
  metadata jsonb;
  displayed_price double precision := NEW.plan_price;
  displayed_currency text := NEW.plan_currency;
  displayed_period text := NEW.plan_period;
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    NEW.role := 'member';
    NEW.start_date := NULL;
    NEW.end_date := NULL;
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.status = 'pending'
     AND OLD.status IN ('active', 'paused')
     AND (OLD.end_date IS NULL OR OLD.end_date > now()) THEN
    RAISE EXCEPTION 'Contact the gym to change your current plan';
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

  -- Approve the exact snapshot requested. An edited catalog entry is a new offer.
  IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'active' THEN
    IF OLD.plan_id IS NULL AND OLD.plan_name IS NOT NULL THEN
      RAISE EXCEPTION 'The requested plan is no longer available';
    END IF;
    NEW.plan_id := OLD.plan_id;
    NEW.plan_name := OLD.plan_name;
    NEW.plan_price := OLD.plan_price;
    NEW.plan_currency := OLD.plan_currency;
    NEW.plan_period := OLD.plan_period;
  ELSIF NEW.status = 'pending' THEN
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
      -- Upsert executes the INSERT trigger first, even for a returning member.
      IF TG_OP = 'INSERT' AND displayed_price IS NOT NULL AND
         ROW(displayed_price, displayed_currency, displayed_period)
         IS DISTINCT FROM ROW(NEW.plan_price, NEW.plan_currency, NEW.plan_period) THEN
        RAISE EXCEPTION 'The plan changed. Reopen the gym and review the current price and period.';
      END IF;
    ELSE
      IF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'pending' THEN
        -- A removed catalog plan leaves the request visible and unapprovable
        -- until the member selects another plan or withdraws the request.
        NEW.plan_name := OLD.plan_name;
        NEW.plan_price := OLD.plan_price;
        NEW.plan_currency := OLD.plan_currency;
        NEW.plan_period := OLD.plan_period;
      ELSE
        NEW.plan_name := NULL;
        NEW.plan_price := NULL;
        NEW.plan_currency := '$';
        NEW.plan_period := 'month';
      END IF;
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
  -- A single base ledger has a single denomination. Scheduled terms have their own ledgers.
  IF TG_OP = 'UPDATE' AND COALESCE(OLD.plan_currency, '$') <> COALESCE(NEW.plan_currency, '$')
     AND EXISTS (SELECT 1 FROM public.gym_membership_details d
                 WHERE d.membership_id = OLD.id AND (d.billed_amount > 0 OR d.amount_paid > 0)) THEN
    RAISE EXCEPTION 'Your payment history is in %. Choose a plan in that currency or contact the gym.', COALESCE(OLD.plan_currency, '$');
  END IF;
  RETURN NEW;
END;
$$;
