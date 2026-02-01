-- Fix RLS: Allow authenticated users to create gyms
-- Run this in Supabase SQL Editor

-- Policy for gyms table
CREATE POLICY "Authenticated users can create gyms" 
ON public.gyms 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Policy for gym_amenities (needed when creating gyms with amenities)
CREATE POLICY "Authenticated users can add gym amenities" 
ON public.gym_amenities 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

-- Policy for gym_plans (needed when creating gyms with pricing plans)
CREATE POLICY "Authenticated users can add gym plans" 
ON public.gym_plans 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);
