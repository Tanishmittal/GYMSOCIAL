-- 1. Create the 'gyms' bucket
insert into storage.buckets (id, name, public)
values ('gyms', 'gyms', true)
on conflict (id) do nothing;

-- 2. Enable public access to view images
create policy "Gym images are publicly accessible"
  on storage.objects for select
  using ( bucket_id = 'gyms' );

-- 3. Allow authenticated users to upload images
create policy "Authenticated users can upload gym images"
  on storage.objects for insert
  with check ( bucket_id = 'gyms' and auth.role() = 'authenticated' );

-- 4. Allow authenticated users to update images
create policy "Authenticated users can update gym images"
  on storage.objects for update
  using ( bucket_id = 'gyms' );
