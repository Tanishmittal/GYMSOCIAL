-- Add biometric and fitness columns to profiles table

ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS age int,
ADD COLUMN IF NOT EXISTS height float,
ADD COLUMN IF NOT EXISTS weight float,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS activity_level text,
ADD COLUMN IF NOT EXISTS fitness_goal text,
ADD COLUMN IF NOT EXISTS equipment_access text[],
ADD COLUMN IF NOT EXISTS specialties text[],
ADD COLUMN IF NOT EXISTS certifications text[];
