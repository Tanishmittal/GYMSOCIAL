-- Restrict gym subscriber roster visibility to the gym owner and active subscribers only.

CREATE OR REPLACE FUNCTION public.get_gym_active_roster(p_gym_id uuid)
RETURNS TABLE (id uuid, user_id uuid, full_name text, username text, avatar_url text, is_verified boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT m.id, p.id, p.full_name, p.username, p.avatar_url, p.is_verified
  FROM public.gym_members m
  JOIN public.profiles p ON p.id = m.user_id
  WHERE m.gym_id = p_gym_id
    AND m.role = 'member'
    AND m.status = 'active'
    AND COALESCE(m.start_date, '-infinity'::timestamptz) <= now()
    AND (m.end_date IS NULL OR m.end_date > now() OR EXISTS (
      SELECT 1 FROM public.gym_membership_terms t WHERE t.membership_id = m.id
        AND t.cancelled_at IS NULL
        AND t.start_date >= COALESCE(m.start_date, '-infinity'::timestamptz)
        AND t.start_date <= now() AND t.end_date > now()
    ))
    AND (
      EXISTS (
        SELECT 1 FROM public.gyms g
        WHERE g.id = p_gym_id AND g.owner_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM public.gym_members viewer
        WHERE viewer.gym_id = p_gym_id
          AND viewer.user_id = auth.uid()
          AND viewer.role = 'member'
          AND viewer.status = 'active'
          AND COALESCE(viewer.start_date, '-infinity'::timestamptz) <= now()
          AND (viewer.end_date IS NULL OR viewer.end_date > now() OR EXISTS (
            SELECT 1 FROM public.gym_membership_terms t WHERE t.membership_id = viewer.id
              AND t.cancelled_at IS NULL
              AND t.start_date >= COALESCE(viewer.start_date, '-infinity'::timestamptz)
              AND t.start_date <= now() AND t.end_date > now()
          ))
      )
    )
  ORDER BY m.created_at DESC
$$;

REVOKE ALL ON FUNCTION public.get_gym_active_roster(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_gym_active_roster(uuid) TO authenticated;
