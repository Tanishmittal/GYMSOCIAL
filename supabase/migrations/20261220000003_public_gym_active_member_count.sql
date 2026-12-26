-- Public active subscriber count RPC (keeps roster details restricted to owner and active subscribers).

CREATE OR REPLACE FUNCTION public.get_gym_active_member_count(p_gym_id uuid)
RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT count(*)::integer
  FROM public.gym_members m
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
$$;

REVOKE ALL ON FUNCTION public.get_gym_active_member_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_gym_active_member_count(uuid) TO anon, authenticated;
