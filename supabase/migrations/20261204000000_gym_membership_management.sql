-- ============================================================================
-- Migration: Gym Membership Management (Owner & User)
-- Date: 2026-12-04
-- Description: Extends gym_members with plan linking, start/end dates,
--              payment tracking, and adds gym_membership_payments table.
-- ============================================================================

-- 1. Extend gym_members with plan, validity dates, and payment tracking columns
ALTER TABLE public.gym_members
  ADD COLUMN IF NOT EXISTS plan_id uuid REFERENCES public.gym_plans(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS plan_name text,
  ADD COLUMN IF NOT EXISTS plan_price double precision,
  ADD COLUMN IF NOT EXISTS plan_currency text DEFAULT '$',
  ADD COLUMN IF NOT EXISTS plan_period text DEFAULT 'month',
  ADD COLUMN IF NOT EXISTS start_date timestamptz,
  ADD COLUMN IF NOT EXISTS end_date timestamptz,
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS amount_paid double precision DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS notes text;

-- 2. Update status and payment_status check constraints safely
ALTER TABLE public.gym_members DROP CONSTRAINT IF EXISTS gym_members_status_check;
ALTER TABLE public.gym_members
  ADD CONSTRAINT gym_members_status_check
  CHECK (status IN ('pending', 'active', 'rejected', 'expired', 'paused'));

ALTER TABLE public.gym_members DROP CONSTRAINT IF EXISTS gym_members_payment_status_check;
ALTER TABLE public.gym_members
  ADD CONSTRAINT gym_members_payment_status_check
  CHECK (payment_status IN ('paid', 'unpaid', 'partial', 'overdue'));

-- 3. Additional RLS policies on gym_members for owners
DROP POLICY IF EXISTS "Gym owners can view all gym members" ON public.gym_members;
CREATE POLICY "Gym owners can view all gym members"
  ON public.gym_members
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_members.gym_id AND owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gym owners can add members" ON public.gym_members;
CREATE POLICY "Gym owners can add members"
  ON public.gym_members
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_members.gym_id AND owner_id = auth.uid()
    )
  );

-- 4. Create gym_membership_payments table for offline/manual payment logs
CREATE TABLE IF NOT EXISTS public.gym_membership_payments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  membership_id uuid REFERENCES public.gym_members(id) ON DELETE CASCADE NOT NULL,
  gym_id uuid REFERENCES public.gyms(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  amount double precision NOT NULL CHECK (amount >= 0),
  currency text DEFAULT '$' NOT NULL,
  payment_method text DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer', 'other')),
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  paid_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gym_membership_payments_membership_id
  ON public.gym_membership_payments(membership_id);

CREATE INDEX IF NOT EXISTS idx_gym_membership_payments_user_id
  ON public.gym_membership_payments(user_id);

ALTER TABLE public.gym_membership_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own membership payments" ON public.gym_membership_payments;
CREATE POLICY "Users can view own membership payments"
  ON public.gym_membership_payments
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Gym owners can view gym membership payments" ON public.gym_membership_payments;
CREATE POLICY "Gym owners can view gym membership payments"
  ON public.gym_membership_payments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_payments.gym_id AND owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Gym owners can record membership payments" ON public.gym_membership_payments;
CREATE POLICY "Gym owners can record membership payments"
  ON public.gym_membership_payments
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.gyms
      WHERE id = gym_membership_payments.gym_id AND owner_id = auth.uid()
    )
  );
