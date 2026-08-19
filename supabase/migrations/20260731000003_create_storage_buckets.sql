-- Create Storage Buckets and Policies for Posts, Avatars, Stories, Gyms, and Progress Photos

-- 1. Insert Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('posts', 'posts', true),
  ('avatars', 'avatars', true),
  ('stories', 'stories', true),
  ('gyms', 'gyms', true),
  ('progress', 'progress', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Public Select Policies
DROP POLICY IF EXISTS "Post images are publicly accessible" ON storage.objects;
CREATE POLICY "Post images are publicly accessible" ON storage.objects FOR SELECT USING ( bucket_id = 'posts' );

DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects FOR SELECT USING ( bucket_id = 'avatars' );

DROP POLICY IF EXISTS "Stories are publicly accessible" ON storage.objects;
CREATE POLICY "Stories are publicly accessible" ON storage.objects FOR SELECT USING ( bucket_id = 'stories' );

DROP POLICY IF EXISTS "Gym images are publicly accessible" ON storage.objects;
CREATE POLICY "Gym images are publicly accessible" ON storage.objects FOR SELECT USING ( bucket_id = 'gyms' );

DROP POLICY IF EXISTS "Progress photos are publicly accessible" ON storage.objects;
CREATE POLICY "Progress photos are publicly accessible" ON storage.objects FOR SELECT USING ( bucket_id = 'progress' );

-- 3. Authenticated Insert Policies
DROP POLICY IF EXISTS "Authenticated users can upload post images" ON storage.objects;
CREATE POLICY "Authenticated users can upload post images" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'posts' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatars" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'avatars' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload stories" ON storage.objects;
CREATE POLICY "Authenticated users can upload stories" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'stories' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload gym images" ON storage.objects;
CREATE POLICY "Authenticated users can upload gym images" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'gyms' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can upload progress photos" ON storage.objects;
CREATE POLICY "Authenticated users can upload progress photos" ON storage.objects FOR INSERT WITH CHECK ( bucket_id = 'progress' AND auth.role() = 'authenticated' );

-- 4. Authenticated Update/Delete Policies
DROP POLICY IF EXISTS "Authenticated users can update post images" ON storage.objects;
CREATE POLICY "Authenticated users can update post images" ON storage.objects FOR UPDATE USING ( bucket_id = 'posts' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can update avatars" ON storage.objects;
CREATE POLICY "Authenticated users can update avatars" ON storage.objects FOR UPDATE USING ( bucket_id = 'avatars' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can update stories" ON storage.objects;
CREATE POLICY "Authenticated users can update stories" ON storage.objects FOR UPDATE USING ( bucket_id = 'stories' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can update gym images" ON storage.objects;
CREATE POLICY "Authenticated users can update gym images" ON storage.objects FOR UPDATE USING ( bucket_id = 'gyms' AND auth.role() = 'authenticated' );

DROP POLICY IF EXISTS "Authenticated users can update progress photos" ON storage.objects;
CREATE POLICY "Authenticated users can update progress photos" ON storage.objects FOR UPDATE USING ( bucket_id = 'progress' AND auth.role() = 'authenticated' );
