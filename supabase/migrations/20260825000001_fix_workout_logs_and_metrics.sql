-- Migration: Fix workout logs, add missing session fields and body weight history table
-- Created at: 2026-08-25

-- 1. Add missing fields to workout_sessions
ALTER TABLE public.workout_sessions 
ADD COLUMN IF NOT EXISTS notes text,
ADD COLUMN IF NOT EXISTS calories_burned float DEFAULT 0,
ADD COLUMN IF NOT EXISTS workout_type text DEFAULT 'Strength';

-- 2. Add set_number to sets table for set ordering
ALTER TABLE public.sets
ADD COLUMN IF NOT EXISTS set_number int DEFAULT 1;

-- 3. Create body_weight_logs table for weight progression tracking over time
CREATE TABLE IF NOT EXISTS public.body_weight_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) NOT NULL,
    weight_kg float NOT NULL,
    logged_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS Policies for body_weight_logs
ALTER TABLE public.body_weight_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'body_weight_logs' AND policyname = 'Users can view their own weight logs'
    ) THEN
        CREATE POLICY "Users can view their own weight logs"
        ON public.body_weight_logs FOR SELECT
        USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'body_weight_logs' AND policyname = 'Users can insert their own weight logs'
    ) THEN
        CREATE POLICY "Users can insert their own weight logs"
        ON public.body_weight_logs FOR INSERT
        WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'body_weight_logs' AND policyname = 'Users can delete their own weight logs'
    ) THEN
        CREATE POLICY "Users can delete their own weight logs"
        ON public.body_weight_logs FOR DELETE
        USING (auth.uid() = user_id);
    END IF;
END $$;
