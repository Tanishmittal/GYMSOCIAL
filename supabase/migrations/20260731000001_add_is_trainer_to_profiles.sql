-- Add missing is_trainer column to profiles table

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_trainer boolean DEFAULT false;
