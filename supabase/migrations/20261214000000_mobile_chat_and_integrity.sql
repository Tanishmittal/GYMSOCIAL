-- Deploy before the mobile client. Existing public media needs a separate object migration.
INSERT INTO storage.buckets (id, name, public) VALUES ('chat-media', 'chat-media', false)
ON CONFLICT (id) DO UPDATE SET public = false;

CREATE POLICY "Send chat images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'chat-media' AND (storage.foldername(name))[1] = auth.uid()::text
    AND array_length(storage.foldername(name), 1) = 2);
CREATE POLICY "Read own conversations' chat images" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'chat-media' AND auth.uid()::text IN
    ((storage.foldername(name))[1], (storage.foldername(name))[2]));

-- Prevent new public chat uploads by outdated clients.
CREATE POLICY "Keep chat images out of public posts" ON storage.objects AS RESTRICTIVE FOR INSERT
WITH CHECK (bucket_id <> 'posts' OR name NOT LIKE 'chat_media/%');

-- Narrow the earlier bucket-wide update policies, including moves between buckets.
CREATE POLICY "Only uploaders may replace media" ON storage.objects AS RESTRICTIVE FOR UPDATE
USING (bucket_id NOT IN ('posts','avatars','gyms','stories','progress','progress_photos','chat-media')
    OR owner_id = auth.uid()::text)
WITH CHECK (bucket_id NOT IN ('posts','avatars','gyms','stories','progress','progress_photos','chat-media')
    OR owner_id = auth.uid()::text);

REVOKE UPDATE ON public.messages FROM PUBLIC, anon, authenticated;
GRANT UPDATE (is_read) ON public.messages TO authenticated;
CREATE POLICY "Only recipients mark messages read" ON public.messages AS RESTRICTIVE FOR UPDATE
USING (receiver_id = auth.uid()) WITH CHECK (receiver_id = auth.uid() AND is_read IS TRUE);

-- Apply the client's page limit after selecting the newest message per partner.
CREATE FUNCTION public.chat_inbox()
RETURNS TABLE (partner_id uuid, full_name text, username text, avatar_url text,
    content text, media_url text, media_type text, created_at timestamptz, unread_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    WITH mine AS (
        SELECT m.*, CASE WHEN m.sender_id = auth.uid() THEN m.receiver_id ELSE m.sender_id END AS partner
        FROM public.messages m WHERE auth.uid() IN (m.sender_id, m.receiver_id)
    ), latest AS (
        SELECT DISTINCT ON (partner) partner, m.content, m.media_url, m.media_type, m.created_at,
            count(*) FILTER (WHERE m.receiver_id = auth.uid() AND NOT m.is_read) OVER (PARTITION BY partner) AS unread
        FROM mine m ORDER BY partner, m.created_at DESC, m.id DESC
    )
    SELECT l.partner, p.full_name::text, p.username::text, p.avatar_url::text,
        l.content, l.media_url, l.media_type, l.created_at, l.unread
    FROM latest l JOIN public.profiles p ON p.id = l.partner
$$;
REVOKE ALL ON FUNCTION public.chat_inbox() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_inbox() TO authenticated;

ALTER TABLE public.gyms ADD COLUMN IF NOT EXISTS is_verified boolean DEFAULT false;
CREATE FUNCTION public.guard_mobile_verification() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF current_user IN ('anon','authenticated') AND
        (CASE WHEN TG_OP = 'INSERT' THEN NEW.is_verified IS TRUE
              ELSE NEW.is_verified IS DISTINCT FROM OLD.is_verified END) THEN
        RAISE EXCEPTION 'Verification is managed by administrators';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER protect_profile_verification BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_mobile_verification();
CREATE TRIGGER protect_gym_verification BEFORE INSERT OR UPDATE ON public.gyms
FOR EACH ROW EXECUTE FUNCTION public.guard_mobile_verification();

-- Validate the resulting totals inside the same transaction as each manual record.
-- Historical rows are left intact.
ALTER TABLE public.gym_membership_details ADD CONSTRAINT manual_record_within_bill
    CHECK (amount_paid <= billed_amount) NOT VALID;
ALTER TABLE public.gym_membership_terms ADD CONSTRAINT manual_record_within_term
    CHECK (amount_paid <= price) NOT VALID;
