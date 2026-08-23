-- ============================================================================
-- Migration: Fix Gym Members Reapply RLS & Notification
-- Date: 2026-08-23
-- Description: Allows users to update their own gym_members record to 'pending'
--              when re-applying, and triggers a join request notification.
-- ============================================================================

-- 1. Add RLS policy for users to update their own membership back to pending
DROP POLICY IF EXISTS "Users can update own membership to reapply" ON public.gym_members;

CREATE POLICY "Users can update own membership to reapply" ON public.gym_members
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 2. Update trigger function to also notify owner when a user re-applies (status -> pending)
CREATE OR REPLACE FUNCTION public.handle_gym_membership_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_gym_owner_id UUID;
    v_gym_title TEXT;
    v_actor_name TEXT;
BEGIN
    -- Handle initial join request (INSERT with pending status)
    IF (TG_OP = 'INSERT' AND NEW.status = 'pending') THEN
        SELECT owner_id, name INTO v_gym_owner_id, v_gym_title FROM public.gyms WHERE id = NEW.gym_id;
        SELECT COALESCE(full_name, username, 'An athlete') INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

        IF v_gym_owner_id IS NOT NULL AND v_gym_owner_id <> NEW.user_id THEN
            INSERT INTO public.notifications (user_id, type, message, data, is_read)
            VALUES (
                v_gym_owner_id,
                'system',
                v_actor_name || ' requested to join ' || COALESCE(v_gym_title, 'the gym'),
                jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_join_request'),
                false
            );
        END IF;

    -- Handle membership status updates (Re-apply, Approval, or Rejection)
    ELSIF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
        SELECT name, owner_id INTO v_gym_title, v_gym_owner_id FROM public.gyms WHERE id = NEW.gym_id;

        IF (NEW.status = 'pending') THEN
            SELECT COALESCE(full_name, username, 'An athlete') INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;
            IF v_gym_owner_id IS NOT NULL AND v_gym_owner_id <> NEW.user_id THEN
                INSERT INTO public.notifications (user_id, type, message, data, is_read)
                VALUES (
                    v_gym_owner_id,
                    'system',
                    v_actor_name || ' requested to join ' || COALESCE(v_gym_title, 'the gym'),
                    jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_join_request'),
                    false
                );
            END IF;

        ELSIF (NEW.status = 'active') THEN
            INSERT INTO public.notifications (user_id, type, message, data, is_read)
            VALUES (
                NEW.user_id,
                'system',
                '🎉 Your request to join ' || COALESCE(v_gym_title, 'the gym') || ' was approved!',
                jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_join_approved'),
                false
            );
        ELSIF (NEW.status = 'rejected') THEN
            INSERT INTO public.notifications (user_id, type, message, data, is_read)
            VALUES (
                NEW.user_id,
                'system',
                'Your request to join ' || COALESCE(v_gym_title, 'the gym') || ' was declined.',
                jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_join_declined'),
                false
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
