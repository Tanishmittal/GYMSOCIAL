begin;
-- RLS limits rows, not columns. Explicit grants also keep future fields private.
revoke select on public.profiles from public, anon, authenticated;
revoke select (age, dob, height, weight, gender, activity_level, fitness_goal, equipment_access)
    on public.profiles from public, anon, authenticated;
grant select (id, username, full_name, avatar_url, bio, title, is_verified, is_trainer,
              specialties, certifications, created_at)
    on public.profiles to anon, authenticated;

create or replace function public.my_fitness_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
    select jsonb_build_object('id', id, 'age', age, 'dob', dob, 'height', height,
        'weight', weight, 'gender', gender, 'activity_level', activity_level,
        'fitness_goal', fitness_goal, 'equipment_access', equipment_access)
    from public.profiles where id = auth.uid()
$$;
revoke all on function public.my_fitness_profile() from public, anon;
grant execute on function public.my_fitness_profile() to authenticated;

commit;
