-- Migration: Add missing title and start_value columns to user_goals table
-- Created at: 2026-08-26

ALTER TABLE public.user_goals 
ADD COLUMN IF NOT EXISTS title text,
ADD COLUMN IF NOT EXISTS start_value float DEFAULT 0;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
