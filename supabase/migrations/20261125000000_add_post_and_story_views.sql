-- Add views_count column to posts and stories
ALTER TABLE public.posts
ADD COLUMN IF NOT EXISTS views_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.stories
ADD COLUMN IF NOT EXISTS views_count integer NOT NULL DEFAULT 0;

-- Track unique post views per user
CREATE TABLE IF NOT EXISTS public.post_views (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(post_id, user_id)
);

-- Track unique story views per user
CREATE TABLE IF NOT EXISTS public.story_views (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    story_id uuid REFERENCES public.stories(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(story_id, user_id)
);

-- Enable RLS
ALTER TABLE public.post_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;

-- Policies for post_views
CREATE POLICY "Users can view own post views or post owners can see views"
    ON public.post_views FOR SELECT
    USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid())
    );

CREATE POLICY "Users can insert own post views"
    ON public.post_views FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Policies for story_views
CREATE POLICY "Users can view own story views or story owners can see views"
    ON public.story_views FOR SELECT
    USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid())
    );

CREATE POLICY "Users can insert own story views"
    ON public.story_views FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Atomic RPC to record unique post view and increment posts.views_count
CREATE OR REPLACE FUNCTION public.record_post_view(p_post_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_inserted boolean := false;
    v_new_count integer;
BEGIN
    IF v_user_id IS NOT NULL THEN
        INSERT INTO public.post_views (post_id, user_id)
        VALUES (p_post_id, v_user_id)
        ON CONFLICT (post_id, user_id) DO NOTHING;

        IF FOUND THEN
            v_inserted := true;
        END IF;
    END IF;

    IF v_inserted THEN
        UPDATE public.posts
        SET views_count = views_count + 1
        WHERE id = p_post_id
        RETURNING views_count INTO v_new_count;
    ELSE
        SELECT views_count INTO v_new_count
        FROM public.posts
        WHERE id = p_post_id;
    END IF;

    RETURN COALESCE(v_new_count, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_post_view(uuid) TO authenticated;

-- Atomic RPC to record unique story view and increment stories.views_count
CREATE OR REPLACE FUNCTION public.record_story_view(p_story_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_inserted boolean := false;
    v_new_count integer;
BEGIN
    IF v_user_id IS NOT NULL THEN
        INSERT INTO public.story_views (story_id, user_id)
        VALUES (p_story_id, v_user_id)
        ON CONFLICT (story_id, user_id) DO NOTHING;

        IF FOUND THEN
            v_inserted := true;
        END IF;
    END IF;

    IF v_inserted THEN
        UPDATE public.stories
        SET views_count = views_count + 1
        WHERE id = p_story_id
        RETURNING views_count INTO v_new_count;
    ELSE
        SELECT views_count INTO v_new_count
        FROM public.stories
        WHERE id = p_story_id;
    END IF;

    RETURN COALESCE(v_new_count, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_post_view(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_story_view(uuid) TO authenticated;
