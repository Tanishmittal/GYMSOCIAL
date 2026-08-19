-- ==============================================================================
-- GYMSOCIAL: Missing Tables & Cascade Fixes
-- Run this in your Supabase SQL Editor
-- ==============================================================================

-- 1. Create progress_photos table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.progress_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    label TEXT DEFAULT 'Progress Photo',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for progress_photos
ALTER TABLE public.progress_photos ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'progress_photos' AND policyname = 'Users can view their own and public progress photos') THEN
        CREATE POLICY "Users can view their own and public progress photos" 
            ON public.progress_photos FOR SELECT 
            USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'progress_photos' AND policyname = 'Users can insert their own progress photos') THEN
        CREATE POLICY "Users can insert their own progress photos" 
            ON public.progress_photos FOR INSERT 
            WITH CHECK (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'progress_photos' AND policyname = 'Users can delete their own progress photos') THEN
        CREATE POLICY "Users can delete their own progress photos" 
            ON public.progress_photos FOR DELETE 
            USING (auth.uid() = user_id);
    END IF;
END $$;


-- 2. Create user_challenges table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    progress INTEGER DEFAULT 0 NOT NULL,
    total INTEGER DEFAULT 30 NOT NULL,
    icon TEXT DEFAULT 'dumbbell.fill',
    color TEXT DEFAULT '#FF6B6B',
    completed BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for user_challenges
ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_challenges' AND policyname = 'Users can view user challenges') THEN
        CREATE POLICY "Users can view user challenges" 
            ON public.user_challenges FOR SELECT 
            USING (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'user_challenges' AND policyname = 'Users can manage their user challenges') THEN
        CREATE POLICY "Users can manage their user challenges" 
            ON public.user_challenges FOR ALL 
            USING (auth.uid() = user_id);
    END IF;
END $$;


-- 3. Modify bookings table to allow nullable class_id (for Day Pass & Open Gym bookings)
DO $$
BEGIN
    ALTER TABLE public.bookings ALTER COLUMN class_id DROP NOT NULL;
EXCEPTION
    WHEN others THEN NULL;
END $$;

-- Add booking_type and gym_id to bookings if not already present
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'booking_type') THEN 
        ALTER TABLE public.bookings ADD COLUMN booking_type TEXT DEFAULT 'class'; 
    END IF; 

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'gym_id') THEN 
        ALTER TABLE public.bookings ADD COLUMN gym_id UUID REFERENCES public.gyms(id) ON DELETE CASCADE; 
    END IF; 
END $$;


-- 4. Create or Replace delete_gym_cascade RPC Function
CREATE OR REPLACE FUNCTION delete_gym_cascade(target_gym_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Verify ownership (security definer bypasses RLS, so verify auth.uid matches owner)
    IF NOT EXISTS (SELECT 1 FROM public.gyms WHERE id = target_gym_id AND (owner_id = auth.uid() OR owner_id IS NULL)) THEN
        RAISE EXCEPTION 'Not authorized to delete this gym';
    END IF;

    -- Delete bookings related to this gym or its classes
    DELETE FROM public.bookings 
    WHERE gym_id = target_gym_id 
       OR class_id IN (SELECT id FROM public.gym_classes WHERE gym_id = target_gym_id);

    -- Delete classes
    DELETE FROM public.gym_classes WHERE gym_id = target_gym_id;

    -- Delete plans
    DELETE FROM public.gym_plans WHERE gym_id = target_gym_id;
    
    -- Delete amenities
    DELETE FROM public.gym_amenities WHERE gym_id = target_gym_id;
    
    -- Delete reviews
    DELETE FROM public.gym_reviews WHERE gym_id = target_gym_id;

    -- Delete gym followers and members if tables exist
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'gym_followers') THEN
        DELETE FROM public.gym_followers WHERE gym_id = target_gym_id;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'gym_members') THEN
        DELETE FROM public.gym_members WHERE gym_id = target_gym_id;
    END IF;

    -- Unlink posts and workout sessions from this gym
    UPDATE public.posts SET gym_id = NULL WHERE gym_id = target_gym_id;
    UPDATE public.workout_sessions SET gym_id = NULL WHERE gym_id = target_gym_id;

    -- Finally delete gym
    DELETE FROM public.gyms WHERE id = target_gym_id;
END;
$$;


-- 5. Storage Buckets configuration for progress_photos (insert if missing)
INSERT INTO storage.buckets (id, name, public)
VALUES ('progress_photos', 'progress_photos', true)
ON CONFLICT (id) DO NOTHING;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Public Access to progress_photos') THEN
        CREATE POLICY "Public Access to progress_photos" ON storage.objects FOR SELECT USING (bucket_id = 'progress_photos');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'objects' AND policyname = 'Users can upload progress photos') THEN
        CREATE POLICY "Users can upload progress photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'progress_photos' AND auth.role() = 'authenticated');
    END IF;
END $$;
