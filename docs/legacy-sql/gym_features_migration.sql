-- Gym Features Migration
-- Adds gym_id to posts, creates gym_followers and gym_members tables

-- 1. Add gym_id to posts table
ALTER TABLE posts ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id);

-- 2. Create gym_followers table (for following gym updates)
CREATE TABLE IF NOT EXISTS gym_followers (
  gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (gym_id, user_id)
);

-- 3. Create gym_members table (for membership with approval)
CREATE TABLE IF NOT EXISTS gym_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  gym_id UUID REFERENCES gyms(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(gym_id, user_id)
);

-- 4. RLS Policies for gym_followers
ALTER TABLE gym_followers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view gym followers"
  ON gym_followers FOR SELECT USING (true);

CREATE POLICY "Users can follow gyms"
  ON gym_followers FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unfollow gyms"
  ON gym_followers FOR DELETE USING (auth.uid() = user_id);

-- 5. RLS Policies for gym_members
ALTER TABLE gym_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active members"
  ON gym_members FOR SELECT USING (status = 'active' OR auth.uid() = user_id);

CREATE POLICY "Users can request to join"
  ON gym_members FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Gym owners can manage members"
  ON gym_members FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM gyms WHERE id = gym_members.gym_id AND owner_id = auth.uid()
    )
  );

CREATE POLICY "Gym owners can remove members"
  ON gym_members FOR DELETE USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM gyms WHERE id = gym_members.gym_id AND owner_id = auth.uid()
    )
  );

-- 6. Add owner_id to gyms if not exists (required for ownership checks)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'gyms' AND column_name = 'owner_id') THEN 
        ALTER TABLE public.gyms ADD COLUMN owner_id UUID REFERENCES public.profiles(id); 
    END IF; 
END $$;
