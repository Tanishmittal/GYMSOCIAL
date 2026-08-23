-- Migration: Fix Posts Cascade Delete & Constraints
-- Description: Adds ON DELETE CASCADE to post_likes, post_comments, and comment_likes
--              so deleting a post or comment cleanly and atomically deletes all associated records
--              without encountering foreign key constraint violations or client RLS blocks.
--              Also adds a cleanup trigger for associated notification records.

DO $$
DECLARE
    r RECORD;
BEGIN
    -- 1. Ensure public.post_likes cascades on post delete
    FOR r IN (
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
         AND tc.table_schema = kcu.table_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'post_likes' 
          AND tc.constraint_type = 'FOREIGN KEY'
          AND kcu.column_name = 'post_id'
    ) LOOP
        EXECUTE 'ALTER TABLE public.post_likes DROP CONSTRAINT ' || quote_ident(r.constraint_name);
    END LOOP;

    ALTER TABLE public.post_likes
      ADD CONSTRAINT post_likes_post_id_fkey
      FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;

    -- 2. Ensure public.post_comments cascades on post delete
    FOR r IN (
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
         AND tc.table_schema = kcu.table_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'post_comments' 
          AND tc.constraint_type = 'FOREIGN KEY'
          AND kcu.column_name = 'post_id'
    ) LOOP
        EXECUTE 'ALTER TABLE public.post_comments DROP CONSTRAINT ' || quote_ident(r.constraint_name);
    END LOOP;

    ALTER TABLE public.post_comments
      ADD CONSTRAINT post_comments_post_id_fkey
      FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;

    -- 3. Ensure public.comment_likes cascades on comment delete
    FOR r IN (
        SELECT tc.constraint_name 
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu 
          ON tc.constraint_name = kcu.constraint_name
         AND tc.table_schema = kcu.table_schema
        WHERE tc.table_schema = 'public' 
          AND tc.table_name = 'comment_likes' 
          AND tc.constraint_type = 'FOREIGN KEY'
          AND kcu.column_name = 'comment_id'
    ) LOOP
        EXECUTE 'ALTER TABLE public.comment_likes DROP CONSTRAINT ' || quote_ident(r.constraint_name);
    END LOOP;

    ALTER TABLE public.comment_likes
      ADD CONSTRAINT comment_likes_comment_id_fkey
      FOREIGN KEY (comment_id) REFERENCES public.post_comments(id) ON DELETE CASCADE;
END $$;

-- 4. Automatically clean up notifications referencing deleted posts
CREATE OR REPLACE FUNCTION public.handle_post_delete_cleanup()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM public.notifications 
    WHERE (data->>'postId')::text = OLD.id::text;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_post_delete_cleanup ON public.posts;
CREATE TRIGGER trg_post_delete_cleanup
AFTER DELETE ON public.posts
FOR EACH ROW
EXECUTE FUNCTION public.handle_post_delete_cleanup();
