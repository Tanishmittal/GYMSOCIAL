begin;

alter table public.profiles
    add column if not exists custom_calorie_target integer
        check (custom_calorie_target is null or (custom_calorie_target >= 500 and custom_calorie_target <= 15000)),
    add column if not exists custom_protein_target integer
        check (custom_protein_target is null or (custom_protein_target >= 0 and custom_protein_target <= 1000)),
    add column if not exists custom_carbs_target integer
        check (custom_carbs_target is null or (custom_carbs_target >= 0 and custom_carbs_target <= 2000)),
    add column if not exists custom_fats_target integer
        check (custom_fats_target is null or (custom_fats_target >= 0 and custom_fats_target <= 1000));

-- Keep custom fitness targets private (accessible only to the owner via my_fitness_profile RPC).
revoke select (
    custom_calorie_target,
    custom_protein_target,
    custom_carbs_target,
    custom_fats_target
) on public.profiles from public, anon, authenticated;

create or replace function public.my_fitness_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
    select jsonb_build_object(
        'id', id,
        'age', age,
        'dob', dob,
        'height', height,
        'weight', weight,
        'gender', gender,
        'activity_level', activity_level,
        'fitness_goal', fitness_goal,
        'equipment_access', equipment_access,
        'custom_calorie_target', custom_calorie_target,
        'custom_protein_target', custom_protein_target,
        'custom_carbs_target', custom_carbs_target,
        'custom_fats_target', custom_fats_target
    )
    from public.profiles where id = auth.uid()
$$;

revoke all on function public.my_fitness_profile() from public, anon;
grant execute on function public.my_fitness_profile() to authenticated;

commit;
