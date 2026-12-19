-- Add owner_id column to gyms table
-- Run this in Supabase SQL Editor

-- 1. Add the column
ALTER TABLE public.gyms 
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id);

-- 2. Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_gyms_owner_id ON public.gyms(owner_id);

-- 3. Update RLS policy to allow owners to update their gyms
DROP POLICY IF EXISTS "Gym owners can update their gyms" ON public.gyms;
CREATE POLICY "Gym owners can update their gyms" 
ON public.gyms 
FOR UPDATE 
USING (auth.uid() = owner_id);

-- 4. Allow owners to delete their gyms
CREATE POLICY "Gym owners can delete their gyms" 
ON public.gyms 
FOR DELETE 
USING (auth.uid() = owner_id);
