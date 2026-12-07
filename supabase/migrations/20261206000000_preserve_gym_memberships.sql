-- Memberships are cancelled with a status update so their balance and history survive.
DROP POLICY IF EXISTS "Gym owners can remove members" ON public.gym_members;

-- Protect a live membership from a new request and retain the requested plan
-- snapshot if its catalog entry is removed.
CREATE OR REPLACE FUNCTION public.set_requested_gym_plan()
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
  RETURN NEW;
END;
$$;

