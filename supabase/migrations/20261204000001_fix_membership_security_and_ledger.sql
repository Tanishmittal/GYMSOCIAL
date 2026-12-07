-- ============================================================================
-- Migration: Fix Membership Financial Privacy, Payment Ledger, & Atomic RPC
-- Date: 2026-12-04
-- ============================================================================

-- 1. Create private 1:1 details table for financial fields & owner notes
CREATE TABLE IF NOT EXISTS public.gym_membership_details (
  membership_id uuid PRIMARY KEY REFERENCES public.gym_members(id) ON DELETE CASCADE,
  gym_id uuid NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('paid', 'unpaid', 'partial', 'overdue')),
  payment_method text
    CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer', 'other')),
  amount_paid double precision NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  last_paid_at timestamptz,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gym_membership_details_gym_id
  ON public.gym_membership_details(gym_id);

CREATE INDEX IF NOT EXISTS idx_gym_membership_details_user_id
  ON public.gym_membership_details(user_id);

ALTER TABLE public.gym_membership_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members and owners can view membership details" ON public.gym_membership_details;
CREATE POLICY "Members and owners can view membership details"
  ON public.gym_membership_details
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_details.gym_id AND owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gym owners can insert membership details" ON public.gym_membership_details;
CREATE POLICY "Gym owners can insert membership details"
  ON public.gym_membership_details
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_details.gym_id AND owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gym owners can update membership details" ON public.gym_membership_details;
CREATE POLICY "Gym owners can update membership details"
  ON public.gym_membership_details
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_details.gym_id AND owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gym owners can delete membership details" ON public.gym_membership_details;
CREATE POLICY "Gym owners can delete membership details"
  ON public.gym_membership_details
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_details.gym_id AND owner_id = auth.uid()
    )
  );

-- Backfill any existing financial data from gym_members into gym_membership_details
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'gym_members' AND column_name = 'payment_status'
  ) THEN
    INSERT INTO public.gym_membership_details (
      membership_id, gym_id, user_id, payment_status, payment_method, amount_paid, last_paid_at, notes
    )
    SELECT
      id,
      gym_id,
      user_id,
      COALESCE(payment_status, 'unpaid'),
      payment_method,
      COALESCE(amount_paid, 0),
      last_paid_at,
      notes
    FROM public.gym_members
    ON CONFLICT (membership_id) DO NOTHING;
  END IF;
END $$;

-- Drop financial & private note columns from public.gym_members so public SELECTs cannot leak them
ALTER TABLE public.gym_members
  DROP COLUMN IF EXISTS payment_status,
  DROP COLUMN IF EXISTS payment_method,
  DROP COLUMN IF EXISTS amount_paid,
  DROP COLUMN IF EXISTS last_paid_at,
  DROP COLUMN IF EXISTS notes;

-- 2. Allow 'cancelled' status on gym_members and allow users to soft-cancel their own membership
ALTER TABLE public.gym_members DROP CONSTRAINT IF EXISTS gym_members_status_check;
ALTER TABLE public.gym_members
  ADD CONSTRAINT gym_members_status_check
  CHECK (status IN ('pending', 'active', 'rejected', 'expired', 'paused', 'cancelled'));

DROP POLICY IF EXISTS "Users can update own membership to reapply" ON public.gym_members;
CREATE POLICY "Users can update own membership to reapply"
  ON public.gym_members
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND status IN ('pending', 'cancelled'));

-- 3. Preserve payment ledger if a gym_members row is ever deleted
ALTER TABLE public.gym_membership_payments
  ALTER COLUMN membership_id DROP NOT NULL;

ALTER TABLE public.gym_membership_payments
  DROP CONSTRAINT IF EXISTS gym_membership_payments_membership_id_fkey;

ALTER TABLE public.gym_membership_payments
  ADD CONSTRAINT gym_membership_payments_membership_id_fkey
  FOREIGN KEY (membership_id)
  REFERENCES public.gym_members(id)
  ON DELETE SET NULL;

-- 4. Atomic RPC for recording an offline payment + updating balance & membership dates
CREATE OR REPLACE FUNCTION public.record_gym_membership_payment(
  p_membership_id uuid,
  p_gym_id uuid,
  p_user_id uuid,
  p_amount double precision,
  p_currency text DEFAULT '$',
  p_payment_method text DEFAULT 'cash',
  p_payment_status text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_new_start_date timestamptz DEFAULT NULL,
  p_new_end_date timestamptz DEFAULT NULL,
  p_activate_membership boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_plan_price double precision;
  v_current_paid double precision := 0;
  v_current_status text := 'unpaid';
  v_new_total_paid double precision;
  v_resolved_status text;
  v_now timestamptz := now();
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gyms WHERE id = p_gym_id AND owner_id = v_actor_id
  ) THEN
    RAISE EXCEPTION 'Only the gym owner can record payments';
  END IF;

  IF p_amount IS NULL OR p_amount < 0 THEN
    RAISE EXCEPTION 'Payment amount must be non-negative';
  END IF;

  SELECT plan_price INTO v_plan_price
  FROM public.gym_members
  WHERE id = p_membership_id AND gym_id = p_gym_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Membership not found';
  END IF;

  SELECT COALESCE(amount_paid, 0), COALESCE(payment_status, 'unpaid')
  INTO v_current_paid, v_current_status
  FROM public.gym_membership_details
  WHERE membership_id = p_membership_id;

  v_new_total_paid := COALESCE(v_current_paid, 0) + p_amount;

  IF p_payment_status IS NOT NULL THEN
    v_resolved_status := p_payment_status;
  ELSIF v_plan_price IS NOT NULL AND v_plan_price > 0 THEN
    IF p_new_end_date IS NOT NULL AND v_current_status = 'paid' THEN
      v_resolved_status := CASE WHEN p_amount >= v_plan_price THEN 'paid' ELSE 'partial' END;
    ELSE
      v_resolved_status := CASE
        WHEN v_new_total_paid >= v_plan_price THEN 'paid'
        WHEN v_new_total_paid > 0 THEN 'partial'
        ELSE 'unpaid'
      END;
    END IF;
  ELSE
    v_resolved_status := CASE WHEN p_amount > 0 THEN 'paid' ELSE 'unpaid' END;
  END IF;

  INSERT INTO public.gym_membership_payments (
    membership_id, gym_id, user_id, amount, currency, payment_method, notes, recorded_by, paid_at
  ) VALUES (
    p_membership_id, p_gym_id, p_user_id, p_amount, COALESCE(NULLIF(p_currency, ''), '$'),
    COALESCE(NULLIF(p_payment_method, ''), 'cash'), NULLIF(BTRIM(p_notes), ''), v_actor_id, v_now
  );

  INSERT INTO public.gym_membership_details (
    membership_id, gym_id, user_id, payment_status, payment_method, amount_paid, last_paid_at, updated_at
  ) VALUES (
    p_membership_id, p_gym_id, p_user_id, v_resolved_status,
    COALESCE(NULLIF(p_payment_method, ''), 'cash'), v_new_total_paid, v_now, v_now
  )
  ON CONFLICT (membership_id) DO UPDATE SET
    payment_status = EXCLUDED.payment_status,
    payment_method = EXCLUDED.payment_method,
    amount_paid = EXCLUDED.amount_paid,
    last_paid_at = EXCLUDED.last_paid_at,
    updated_at = v_now;

  IF p_new_start_date IS NOT NULL OR p_new_end_date IS NOT NULL OR p_activate_membership THEN
    UPDATE public.gym_members
    SET
      start_date = COALESCE(p_new_start_date, start_date),
      end_date = COALESCE(p_new_end_date, end_date),
      status = CASE WHEN p_activate_membership THEN 'active' ELSE status END
    WHERE id = p_membership_id;
  END IF;

  RETURN jsonb_build_object(
    'payment_status', v_resolved_status,
    'amount_paid', v_new_total_paid
  );
END;
$$;
