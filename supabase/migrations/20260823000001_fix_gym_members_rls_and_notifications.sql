-- Migration: Fix Gym Members RLS Policy & Notifications Insert Policy
-- Date: 2026-08-23

-- 1. Fix public.gym_members SELECT policy so gym owners can view pending requests
DROP POLICY IF EXISTS "Anyone can view active members" ON public.gym_members;
DROP POLICY IF EXISTS "Anyone can view active members or owners view all" ON public.gym_members;

CREATE POLICY "Anyone can view active members or owners view all" ON public.gym_members
FOR SELECT USING (
    status = 'active'
    OR auth.uid() = user_id
    OR EXISTS (
        SELECT 1 FROM public.gyms WHERE id = gym_members.gym_id AND owner_id = auth.uid()
    )
);

-- 2. Ensure public.notifications allows authenticated users to insert notifications
DROP POLICY IF EXISTS "Users can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated users can insert notifications" ON public.notifications;

CREATE POLICY "Authenticated users can insert notifications" ON public.notifications
FOR INSERT WITH CHECK (
    auth.role() = 'authenticated'
);

-- 3. Enable realtime for gym_members if not already enabled
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND tablename = 'gym_members'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.gym_members;
        END IF;
    END IF;
END $$;
