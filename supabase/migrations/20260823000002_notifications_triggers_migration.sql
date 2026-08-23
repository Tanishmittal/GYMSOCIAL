-- ============================================================================
-- Migration: Notifications System - PostgreSQL Database Triggers
-- Date: 2026-08-23
-- Description: Automatically generates notifications for gym actions and social
--              interactions atomically using SECURITY DEFINER triggers.
-- ============================================================================

-- 1. Helper function to check publication and add table to realtime
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
        END IF;
    END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Trigger Function: Gym Membership Requests, Approvals & Rejections
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_gym_membership_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_gym_owner_id UUID;
    v_gym_title TEXT;
    v_actor_name TEXT;
BEGIN
    -- Handle new join request (INSERT with pending status)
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

    -- Handle membership status updates (Approval or Rejection)
    ELSIF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
        SELECT name INTO v_gym_title FROM public.gyms WHERE id = NEW.gym_id;

        IF (NEW.status = 'active') THEN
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

DROP TRIGGER IF EXISTS trg_gym_membership_notification ON public.gym_members;
CREATE TRIGGER trg_gym_membership_notification
AFTER INSERT OR UPDATE OF status ON public.gym_members
FOR EACH ROW
EXECUTE FUNCTION public.handle_gym_membership_notification();


-- ----------------------------------------------------------------------------
-- 3. Trigger Function: Gym Follows
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_gym_follower_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_gym_owner_id UUID;
    v_gym_title TEXT;
    v_actor_name TEXT;
BEGIN
    SELECT owner_id, name INTO v_gym_owner_id, v_gym_title FROM public.gyms WHERE id = NEW.gym_id;
    SELECT COALESCE(full_name, username, 'An athlete') INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    IF v_gym_owner_id IS NOT NULL AND v_gym_owner_id <> NEW.user_id THEN
        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            v_gym_owner_id,
            'follow',
            v_actor_name || ' started following ' || COALESCE(v_gym_title, 'the gym'),
            jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_follow'),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_gym_follower_notification ON public.gym_followers;
CREATE TRIGGER trg_gym_follower_notification
AFTER INSERT ON public.gym_followers
FOR EACH ROW
EXECUTE FUNCTION public.handle_gym_follower_notification();


-- ----------------------------------------------------------------------------
-- 4. Trigger Function: Gym Reviews
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_gym_review_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_gym_owner_id UUID;
    v_gym_title TEXT;
    v_actor_name TEXT;
BEGIN
    SELECT owner_id, name INTO v_gym_owner_id, v_gym_title FROM public.gyms WHERE id = NEW.gym_id;
    SELECT COALESCE(full_name, username, 'A member') INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    IF v_gym_owner_id IS NOT NULL AND v_gym_owner_id <> NEW.user_id THEN
        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            v_gym_owner_id,
            'system',
            v_actor_name || ' left a ' || NEW.rating || '★ review for ' || COALESCE(v_gym_title, 'the gym'),
            jsonb_build_object('gymId', NEW.gym_id, 'type', 'gym_review'),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_gym_review_notification ON public.gym_reviews;
CREATE TRIGGER trg_gym_review_notification
AFTER INSERT ON public.gym_reviews
FOR EACH ROW
EXECUTE FUNCTION public.handle_gym_review_notification();


-- ----------------------------------------------------------------------------
-- 5. Trigger Function: Post Likes
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_post_like_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_post_author_id UUID;
    v_post_image TEXT;
    v_actor_name TEXT;
BEGIN
    SELECT author_id, image_url INTO v_post_author_id, v_post_image FROM public.posts WHERE id = NEW.post_id;
    SELECT COALESCE(full_name, username, 'Someone') INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    IF v_post_author_id IS NOT NULL AND v_post_author_id <> NEW.user_id THEN
        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            v_post_author_id,
            'like',
            v_actor_name || ' liked your post',
            jsonb_build_object('postId', NEW.post_id, 'type', 'post_like', 'postImage', v_post_image),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_post_like_notification ON public.post_likes;
CREATE TRIGGER trg_post_like_notification
AFTER INSERT ON public.post_likes
FOR EACH ROW
EXECUTE FUNCTION public.handle_post_like_notification();


-- ----------------------------------------------------------------------------
-- 6. Trigger Function: Post Comments
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_post_comment_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_post_author_id UUID;
    v_post_image TEXT;
    v_actor_name TEXT;
    v_snippet TEXT;
BEGIN
    SELECT author_id, image_url INTO v_post_author_id, v_post_image FROM public.posts WHERE id = NEW.post_id;
    SELECT COALESCE(full_name, username, 'Someone') INTO v_actor_name FROM public.profiles WHERE id = NEW.author_id;

    IF v_post_author_id IS NOT NULL AND v_post_author_id <> NEW.author_id THEN
        v_snippet := SUBSTRING(NEW.content FROM 1 FOR 35);
        IF LENGTH(NEW.content) > 35 THEN
            v_snippet := v_snippet || '...';
        END IF;

        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            v_post_author_id,
            'comment',
            v_actor_name || ' commented: "' || v_snippet || '"',
            jsonb_build_object('postId', NEW.post_id, 'commentId', NEW.id, 'type', 'post_comment', 'postImage', v_post_image),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_post_comment_notification ON public.post_comments;
CREATE TRIGGER trg_post_comment_notification
AFTER INSERT ON public.post_comments
FOR EACH ROW
EXECUTE FUNCTION public.handle_post_comment_notification();


-- ----------------------------------------------------------------------------
-- 7. Trigger Function: User Follows
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_user_follow_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_actor_name TEXT;
BEGIN
    SELECT COALESCE(full_name, username, 'Someone') INTO v_actor_name FROM public.profiles WHERE id = NEW.follower_id;

    IF NEW.following_id <> NEW.follower_id THEN
        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            NEW.following_id,
            'follow',
            v_actor_name || ' started following you',
            jsonb_build_object('userId', NEW.follower_id, 'type', 'user_follow'),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_user_follow_notification ON public.followers;
CREATE TRIGGER trg_user_follow_notification
AFTER INSERT ON public.followers
FOR EACH ROW
EXECUTE FUNCTION public.handle_user_follow_notification();


-- ----------------------------------------------------------------------------
-- 8. Clean RLS Policies on notifications (Users view/update/delete own only)
-- ----------------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete their notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can insert notifications" ON public.notifications;
DROP POLICY IF EXISTS "Authenticated users can insert notifications" ON public.notifications;

CREATE POLICY "Users can view their notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their notifications"
ON public.notifications FOR DELETE
USING (auth.uid() = user_id);
