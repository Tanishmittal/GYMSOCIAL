-- 1. Ensure owner_id column exists (idempotent check)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'gyms' AND column_name = 'owner_id') THEN 
        ALTER TABLE public.gyms ADD COLUMN owner_id uuid references public.profiles(id); 
    END IF; 
END $$;

-- 2. Create the Clean Up RPC
create or replace function delete_gym_cascade(target_gym_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  -- verify ownership (optional, depending on if you trust the caller. Secure way is to check auth.uid())
  -- If owner_id is null, this check might fail for old rows. 
  -- Let's assume strict ownership:
  if not exists (select 1 from public.gyms where id = target_gym_id and (owner_id = auth.uid() or owner_id is null)) then
     -- Allow if owner_id is null (migration fallback) or matches
     -- But strictly speaking, if RLS prevented select, we wouldn't see it anyway.
     -- Let's just trust the input IF the user can select it via RLS.
     -- But 'security definer' bypasses RLS, so we MUST check ownership.
     if not exists (select 1 from public.gyms where id = target_gym_id and owner_id = auth.uid()) then
        raise exception 'Not authorized to delete this gym';
     end if;
  end if;

  -- Delete bookings for classes of this gym
  delete from public.bookings 
  where class_id in (select id from public.gym_classes where gym_id = target_gym_id);

  -- Delete classes
  delete from public.gym_classes where gym_id = target_gym_id;

  -- Delete plans
  delete from public.gym_plans where gym_id = target_gym_id;
  
  -- Delete amenities
  delete from public.gym_amenities where gym_id = target_gym_id;
  
  -- Delete reviews
  delete from public.gym_reviews where gym_id = target_gym_id;

  -- Unlink workout sessions
  update public.workout_sessions set gym_id = null where gym_id = target_gym_id;

  -- Finally delete gym
  delete from public.gyms where id = target_gym_id;
end;
$$;
