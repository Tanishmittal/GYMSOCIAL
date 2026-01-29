-- Mock Data for GymSocial UI Verification
-- This script seeds mock profiles, posts, and stories.
-- Note: Replace '00000000-0000-0000-0000-000000000000' with your actual user ID if you want to see posts from "You".

-- IMPORTANT: Bypass foreign key checks to allow mock IDs not in auth.users
SET session_replication_role = 'replica';

BEGIN;

-- 1. Insert Mock Profiles
INSERT INTO public.profiles (id, username, full_name, avatar_url, bio, title, is_trainer, is_verified)
VALUES 
  ('a1111111-1111-1111-1111-a11111111111', 'fitness_junkie', 'Sarah Chen', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', 'Consistency is key! 💪 Marathon runner & HIIT lover.', 'Endurance Athlete', false, true),
  ('b2222222-2222-2222-2222-b22222222222', 'yoga_flow', 'Elena Rodriguez', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150', 'Finding balance through movement. 🧘‍♀️', 'Yoga Instructor', true, true),
  ('c3333333-3333-3333-3333-c33333333333', 'power_lifter_99', 'David Miller', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 'Lifting heavy things and putting them down.', 'Powerlifter', false, false),
  ('d4444444-4444-4444-4444-d44444444444', 'coach_marcus', 'Marcus Rivera', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150', 'Hybrid athlete. Helping you reach your peak performance.', 'Head Coach', true, true)
ON CONFLICT (id) DO UPDATE SET 
  username = EXCLUDED.username, 
  full_name = EXCLUDED.full_name, 
  avatar_url = EXCLUDED.avatar_url;

-- 2. Insert Mock Posts
INSERT INTO public.posts (id, author_id, content, image_url, location, stats, created_at)
VALUES 
  (uuid_generate_v4(), 'a1111111-1111-1111-1111-a11111111111', 'Morning run done! Feeling energized for the day ahead. 🏃‍♀️✨', 'https://images.unsplash.com/photo-1502675135487-e971002a6adb?w=800', 'Central Park, NY', '[{"label": "Distance", "value": "8.5 km"}, {"label": "Pace", "value": "5:12 /km"}]'::jsonb, now() - interval '2 hours'),
  (uuid_generate_v4(), 'c3333333-3333-3333-3333-c33333333333', 'New PR on bench today! 3 plates feels good. 🏋️‍♂️', 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800', 'Iron Gym', '[{"label": "Bench Press", "value": "140 kg"}]'::jsonb, now() - interval '5 hours'),
  (uuid_generate_v4(), 'b2222222-2222-2222-2222-b22222222222', 'Sunrise yoga session was pure magic. Grateful for this practice.', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800', 'Zen Studio', null, now() - interval '8 hours'),
  (uuid_generate_v4(), 'd4444444-4444-4444-4444-d44444444444', 'Tips for better recovery: 1. Sleep 8h, 2. Hydrate, 3. Listen to your body. Stay consistent!', null, 'Performance Hub', null, now() - interval '1 day'),
  (uuid_generate_v4(), 'a1111111-1111-1111-1111-a11111111111', 'Post-workout fuel! 🥑🍓 Healthy eating is 80% of the battle.', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800', 'The Green Cafe', null, now() - interval '2 days');

-- 3. Insert Mock Stories
INSERT INTO public.stories (user_id, image_url, expires_at, created_at)
VALUES 
  ('a1111111-1111-1111-1111-a11111111111', 'https://images.unsplash.com/photo-1517836357463-d25dfeac00ad?w=400', now() + interval '24 hours', now() - interval '1 hour'),
  ('b2222222-2222-2222-2222-b22222222222', 'https://images.unsplash.com/photo-1518611012118-2969c6360207?w=400', now() + interval '24 hours', now() - interval '4 hours'),
  ('d4444444-4444-4444-4444-d44444444444', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400', now() + interval '24 hours', now() - interval '12 hours');

-- 4. Add some activity (Likes & Comments)
DO $$
DECLARE
    post_id_1 uuid;
    post_id_2 uuid;
BEGIN
    SELECT id INTO post_id_1 FROM public.posts WHERE author_id = 'a1111111-1111-1111-1111-a11111111111' LIMIT 1;
    SELECT id INTO post_id_2 FROM public.posts WHERE author_id = 'c3333333-3333-3333-3333-c33333333333' LIMIT 1;

    IF post_id_1 IS NOT NULL THEN
        INSERT INTO public.post_likes (post_id, user_id) VALUES (post_id_1, 'b2222222-2222-2222-2222-b22222222222') ON CONFLICT DO NOTHING;
        INSERT INTO public.post_comments (post_id, author_id, content) VALUES (post_id_1, 'd4444444-4444-4444-4444-d44444444444', 'Keep it up Sarah! Amazing pace.') ON CONFLICT DO NOTHING;
    END IF;

    IF post_id_2 IS NOT NULL THEN
        INSERT INTO public.post_likes (post_id, user_id) VALUES (post_id_2, 'd4444444-4444-4444-4444-d44444444444') ON CONFLICT DO NOTHING;
    END IF;
END $$;

COMMIT;

-- Reset bypass
SET session_replication_role = 'origin';
