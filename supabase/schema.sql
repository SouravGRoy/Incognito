-- =====================================================
-- CAMPUSVERSE DATABASE SCHEMA
-- Complete Supabase SQL with RLS Policies
-- =====================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- CORE TABLES
-- =====================================================

-- Cities Table
CREATE TABLE IF NOT EXISTS cities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Colleges Table
CREATE TABLE IF NOT EXISTS colleges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('college', 'school')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(name, city_id)
);

-- Users Table (Extended from auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  username TEXT UNIQUE,
  anonymous_id TEXT UNIQUE NOT NULL,
  profile_picture TEXT,
  age INTEGER NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  city_id UUID REFERENCES cities(id),
  primary_college_id UUID REFERENCES colleges(id),
  secondary_college_id UUID REFERENCES colleges(id),
  bio TEXT,
  school_mode BOOLEAN DEFAULT FALSE,
  is_premium BOOLEAN DEFAULT FALSE,
  premium_expiry TIMESTAMP WITH TIME ZONE,
  points INTEGER DEFAULT 0,
  report_count INTEGER DEFAULT 0,
  is_banned BOOLEAN DEFAULT FALSE,
  interest_hashtags TEXT[],
  cover_photo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Communities Table
CREATE TABLE IF NOT EXISTS communities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  subtitle TEXT,
  avatar_url TEXT,
  type TEXT CHECK (type IN ('college', 'city', 'school')),
  college_id UUID REFERENCES colleges(id),
  city_id UUID REFERENCES cities(id),
  member_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Community Members Table
CREATE TABLE IF NOT EXISTS community_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(community_id, user_id)
);

-- Posts Table
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT,
  media_urls TEXT[],
  media_type TEXT CHECK (media_type IN ('image', 'video', 'text', 'poll')),
  is_anonymous BOOLEAN DEFAULT FALSE,
  event_id UUID,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Poll Options (for poll posts)
CREATE TABLE IF NOT EXISTS poll_options (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  votes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Poll Votes
CREATE TABLE IF NOT EXISTS poll_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poll_option_id UUID REFERENCES poll_options(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(poll_option_id, user_id)
);

-- Likes Table
CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- Comments Table
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_anonymous BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bookmarks Table
CREATE TABLE IF NOT EXISTS bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- Stories Table
CREATE TABLE IF NOT EXISTS stories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT CHECK (media_type IN ('image', 'video')),
  is_anonymous BOOLEAN DEFAULT FALSE,
  views_count INTEGER DEFAULT 0,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Story Views
CREATE TABLE IF NOT EXISTS story_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(story_id, user_id)
);

-- Events Table
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  created_by UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  category TEXT,
  event_date DATE NOT NULL,
  event_time TIME,
  location TEXT,
  is_18_plus BOOLEAN DEFAULT FALSE,
  interested_count INTEGER DEFAULT 0,
  going_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Event Responses
CREATE TABLE IF NOT EXISTS event_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  response_type TEXT CHECK (response_type IN ('interested', 'going')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- Event Comments (Anonymous)
CREATE TABLE IF NOT EXISTS event_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  gender_indicator TEXT CHECK (gender_indicator IN ('F', 'M', 'O')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Anonymous Group Chats (One per community)
CREATE TABLE IF NOT EXISTS anonymous_group_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Anonymous Group Messages
CREATE TABLE IF NOT EXISTS anonymous_group_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID REFERENCES anonymous_group_chats(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Private Anonymous Chats (24h/48h expiry)
CREATE TABLE IF NOT EXISTS private_anonymous_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id UUID REFERENCES users(id) ON DELETE CASCADE,
  user2_id UUID REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  user1_revealed BOOLEAN DEFAULT FALSE,
  user2_revealed BOOLEAN DEFAULT FALSE,
  status TEXT CHECK (status IN ('active', 'expired', 'revealed', 'ignored')) DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user1_id, user2_id)
);

-- Private Anonymous Messages
CREATE TABLE IF NOT EXISTS private_anonymous_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID REFERENCES private_anonymous_chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real Private Chats (After reveal)
CREATE TABLE IF NOT EXISTS private_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id UUID REFERENCES users(id) ON DELETE CASCADE,
  user2_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('pending', 'accepted', 'blocked')) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user1_id, user2_id)
);

-- Private Chat Messages
CREATE TABLE IF NOT EXISTS private_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chat_id UUID REFERENCES private_chats(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Follows Table
CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id UUID REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id)
);

-- Crush Mode Table
CREATE TABLE IF NOT EXISTS crushes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  to_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  compliment TEXT NOT NULL,
  is_mutual BOOLEAN DEFAULT FALSE,
  is_revealed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  week_of_year INTEGER NOT NULL,
  UNIQUE(from_user_id, to_user_id, week_of_year)
);

-- Points Table
CREATE TABLE IF NOT EXISTS points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  points_earned INTEGER NOT NULL,
  action_type TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Coupons Table
CREATE TABLE IF NOT EXISTS coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  brand TEXT,
  points_required INTEGER NOT NULL,
  total_quantity INTEGER,
  remaining_quantity INTEGER,
  expiry_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Coupons (Redeemed)
CREATE TABLE IF NOT EXISTS user_coupons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  coupon_id UUID REFERENCES coupons(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_used BOOLEAN DEFAULT FALSE
);

-- Reports Table
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reported_post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT CHECK (status IN ('pending', 'confirmed', 'dismissed')) DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Moderation Filters
CREATE TABLE IF NOT EXISTS moderation_filters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  word TEXT NOT NULL UNIQUE,
  severity TEXT CHECK (severity IN ('mild', 'medium', 'severe')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT,
  message TEXT,
  data JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update users.updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger: Update posts.updated_at
CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function: Generate unique anonymous ID
CREATE OR REPLACE FUNCTION generate_anonymous_id()
RETURNS TEXT AS $$
DECLARE
  adjectives TEXT[] := ARRAY['Swift', 'Silent', 'Mystic', 'Cosmic', 'Stellar', 'Shadow', 'Bright', 'Wild', 'Clever', 'Bold', 'Raven', 'Phoenix', 'Dragon', 'Tiger', 'Wolf', 'Eagle', 'Falcon', 'Hawk', 'Lion', 'Bear'];
  random_adjective TEXT;
  random_number INTEGER;
  new_id TEXT;
  id_exists BOOLEAN;
BEGIN
  LOOP
    random_adjective := adjectives[floor(random() * array_length(adjectives, 1) + 1)];
    random_number := floor(random() * 1000 + 1)::INTEGER;
    new_id := random_adjective || '#' || random_number;
    
    SELECT EXISTS(SELECT 1 FROM users WHERE anonymous_id = new_id) INTO id_exists;
    
    IF NOT id_exists THEN
      RETURN new_id;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function: Auto-join communities on user creation
CREATE OR REPLACE FUNCTION auto_join_communities()
RETURNS TRIGGER AS $$
DECLARE
  primary_community_id UUID;
  city_community_id UUID;
  secondary_community_id UUID;
BEGIN
  -- Join primary college community
  IF NEW.primary_college_id IS NOT NULL THEN
    SELECT id INTO primary_community_id 
    FROM communities 
    WHERE college_id = NEW.primary_college_id AND type = 'college';
    
    IF primary_community_id IS NOT NULL THEN
      INSERT INTO community_members (community_id, user_id)
      VALUES (primary_community_id, NEW.id)
      ON CONFLICT DO NOTHING;
      
      UPDATE communities 
      SET member_count = member_count + 1 
      WHERE id = primary_community_id;
    END IF;
  END IF;
  
  -- Join city community
  IF NEW.city_id IS NOT NULL THEN
    SELECT id INTO city_community_id 
    FROM communities 
    WHERE city_id = NEW.city_id AND type = 'city';
    
    IF city_community_id IS NOT NULL THEN
      INSERT INTO community_members (community_id, user_id)
      VALUES (city_community_id, NEW.id)
      ON CONFLICT DO NOTHING;
      
      UPDATE communities 
      SET member_count = member_count + 1 
      WHERE id = city_community_id;
    END IF;
  END IF;
  
  -- Join secondary college community
  IF NEW.secondary_college_id IS NOT NULL THEN
    SELECT id INTO secondary_community_id 
    FROM communities 
    WHERE college_id = NEW.secondary_college_id AND type = 'college';
    
    IF secondary_community_id IS NOT NULL THEN
      INSERT INTO community_members (community_id, user_id)
      VALUES (secondary_community_id, NEW.id)
      ON CONFLICT DO NOTHING;
      
      UPDATE communities 
      SET member_count = member_count + 1 
      WHERE id = secondary_community_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-join communities
CREATE TRIGGER trigger_auto_join_communities
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION auto_join_communities();

-- Function: Update like count
CREATE OR REPLACE FUNCTION update_like_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update like count
CREATE TRIGGER trigger_update_like_count
  AFTER INSERT OR DELETE ON likes
  FOR EACH ROW
  EXECUTE FUNCTION update_like_count();

-- Function: Update comment count
CREATE OR REPLACE FUNCTION update_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update comment count
CREATE TRIGGER trigger_update_comment_count
  AFTER INSERT OR DELETE ON comments
  FOR EACH ROW
  EXECUTE FUNCTION update_comment_count();

-- Function: Award points
CREATE OR REPLACE FUNCTION award_points(
  p_user_id UUID,
  p_points INTEGER,
  p_action_type TEXT,
  p_description TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  multiplier INTEGER := 1;
  is_premium_user BOOLEAN;
BEGIN
  SELECT is_premium INTO is_premium_user FROM users WHERE id = p_user_id;
  
  IF is_premium_user THEN
    multiplier := 3;
  END IF;
  
  INSERT INTO points (user_id, points_earned, action_type, description)
  VALUES (p_user_id, p_points * multiplier, p_action_type, p_description);
  
  UPDATE users 
  SET points = points + (p_points * multiplier)
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql;

-- Function: Check and ban user
CREATE OR REPLACE FUNCTION check_and_ban_user()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'confirmed' THEN
    UPDATE users 
    SET report_count = report_count + 1 
    WHERE id = NEW.reported_user_id;
    
    UPDATE users 
    SET is_banned = TRUE 
    WHERE id = NEW.reported_user_id AND report_count >= 3;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Check and ban user
CREATE TRIGGER trigger_check_and_ban_user
  AFTER UPDATE ON reports
  FOR EACH ROW
  WHEN (NEW.status = 'confirmed')
  EXECUTE FUNCTION check_and_ban_user();

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE story_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_anonymous_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_anonymous_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE crushes ENABLE ROW LEVEL SECURITY;
ALTER TABLE points ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Cities and Colleges (Public read)
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cities are viewable by everyone" ON cities
  FOR SELECT USING (true);

CREATE POLICY "Colleges are viewable by everyone" ON colleges
  FOR SELECT USING (true);

-- Users Policies
CREATE POLICY "Users can view all users" ON users
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Communities Policies
CREATE POLICY "Communities are viewable by everyone" ON communities
  FOR SELECT USING (true);

CREATE POLICY "Users can create communities" ON communities
  FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Community Members Policies
CREATE POLICY "Community members are viewable by community members" ON community_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = community_members.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join communities" ON community_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave communities" ON community_members
  FOR DELETE USING (auth.uid() = user_id);

-- Posts Policies
CREATE POLICY "Posts are viewable by community members" ON posts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = posts.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create posts in their communities" ON posts
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = posts.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own posts" ON posts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = user_id);

-- Likes Policies
CREATE POLICY "Likes are viewable by everyone" ON likes
  FOR SELECT USING (true);

CREATE POLICY "Users can like posts" ON likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike posts" ON likes
  FOR DELETE USING (auth.uid() = user_id);

-- Comments Policies
CREATE POLICY "Comments are viewable by everyone" ON comments
  FOR SELECT USING (true);

CREATE POLICY "Users can comment on posts" ON comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments" ON comments
  FOR DELETE USING (auth.uid() = user_id);

-- Bookmarks Policies
CREATE POLICY "Users can view their own bookmarks" ON bookmarks
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can bookmark posts" ON bookmarks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove bookmarks" ON bookmarks
  FOR DELETE USING (auth.uid() = user_id);

-- Stories Policies
CREATE POLICY "Stories are viewable by community members" ON stories
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = stories.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create stories" ON stories
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stories" ON stories
  FOR DELETE USING (auth.uid() = user_id);

-- Events Policies
CREATE POLICY "Events are viewable by community members" ON events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = events.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Premium users can create events" ON events
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.is_premium = true
    )
  );

CREATE POLICY "Users can update their own events" ON events
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own events" ON events
  FOR DELETE USING (auth.uid() = created_by);

-- Event Responses Policies
CREATE POLICY "Event responses are viewable by everyone" ON event_responses
  FOR SELECT USING (true);

CREATE POLICY "Users can respond to events" ON event_responses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their event responses" ON event_responses
  FOR UPDATE USING (auth.uid() = user_id);

-- Anonymous Group Chat Policies
CREATE POLICY "Group chats are viewable by community members" ON anonymous_group_chats
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM community_members cm
      WHERE cm.community_id = anonymous_group_chats.community_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Group messages are viewable by community members" ON anonymous_group_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM anonymous_group_chats agc
      JOIN community_members cm ON cm.community_id = agc.community_id
      WHERE agc.id = anonymous_group_messages.chat_id
      AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can send group messages" ON anonymous_group_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Private Anonymous Chat Policies
CREATE POLICY "Users can view their own anonymous chats" ON private_anonymous_chats
  FOR SELECT USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create anonymous chats" ON private_anonymous_chats
  FOR INSERT WITH CHECK (auth.uid() = user1_id);

CREATE POLICY "Users can update their own anonymous chats" ON private_anonymous_chats
  FOR UPDATE USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can view their anonymous messages" ON private_anonymous_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM private_anonymous_chats pac
      WHERE pac.id = private_anonymous_messages.chat_id
      AND (pac.user1_id = auth.uid() OR pac.user2_id = auth.uid())
    )
  );

CREATE POLICY "Users can send anonymous messages" ON private_anonymous_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Private Chat Policies
CREATE POLICY "Users can view their own chats" ON private_chats
  FOR SELECT USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create chat requests" ON private_chats
  FOR INSERT WITH CHECK (auth.uid() = user1_id);

CREATE POLICY "Users can update their chats" ON private_chats
  FOR UPDATE USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can view their private messages" ON private_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM private_chats pc
      WHERE pc.id = private_messages.chat_id
      AND (pc.user1_id = auth.uid() OR pc.user2_id = auth.uid())
    )
  );

CREATE POLICY "Users can send private messages" ON private_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM private_chats pc
      WHERE pc.id = chat_id
      AND (
        pc.status = 'accepted' OR
        (pc.status = 'pending' AND pc.user1_id = auth.uid())
      )
    )
  );

-- Follows Policies
CREATE POLICY "Follows are viewable by everyone" ON follows
  FOR SELECT USING (true);

CREATE POLICY "Users can follow others" ON follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow others" ON follows
  FOR DELETE USING (auth.uid() = follower_id);

-- Crushes Policies
CREATE POLICY "Users can view crushes involving them" ON crushes
  FOR SELECT USING (
    auth.uid() = from_user_id OR 
    (auth.uid() = to_user_id AND is_revealed = true)
  );

CREATE POLICY "Users can send crushes" ON crushes
  FOR INSERT WITH CHECK (auth.uid() = from_user_id);

-- Points Policies
CREATE POLICY "Users can view their own points" ON points
  FOR SELECT USING (auth.uid() = user_id);

-- Coupons Policies
CREATE POLICY "Coupons are viewable by everyone" ON coupons
  FOR SELECT USING (true);

CREATE POLICY "Users can view their own coupons" ON user_coupons
  FOR SELECT USING (auth.uid() = user_id);

-- Reports Policies
CREATE POLICY "Users can view their own reports" ON reports
  FOR SELECT USING (auth.uid() = reporter_id);

CREATE POLICY "Users can create reports" ON reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- Notifications Policies
CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- SEED DATA (Sample Cities and Colleges)
-- =====================================================

-- Insert sample cities
INSERT INTO cities (name, state) VALUES
  ('Mumbai', 'Maharashtra'),
  ('Delhi', 'Delhi'),
  ('Bangalore', 'Karnataka'),
  ('Kolkata', 'West Bengal'),
  ('Chennai', 'Tamil Nadu'),
  ('Pune', 'Maharashtra'),
  ('Hyderabad', 'Telangana')
ON CONFLICT DO NOTHING;

-- Insert sample colleges (will be expanded based on usage)
DO $$
DECLARE
  mumbai_id UUID;
  delhi_id UUID;
  bangalore_id UUID;
BEGIN
  SELECT id INTO mumbai_id FROM cities WHERE name = 'Mumbai';
  SELECT id INTO delhi_id FROM cities WHERE name = 'Delhi';
  SELECT id INTO bangalore_id FROM cities WHERE name = 'Bangalore';
  
  INSERT INTO colleges (name, city_id, type) VALUES
    ('University of Mumbai', mumbai_id, 'college'),
    ('IIT Bombay', mumbai_id, 'college'),
    ('Delhi University', delhi_id, 'college'),
    ('IIT Delhi', delhi_id, 'college'),
    ('Bangalore University', bangalore_id, 'college'),
    ('IISc Bangalore', bangalore_id, 'college')
  ON CONFLICT DO NOTHING;
END $$;

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX idx_users_city ON users(city_id);
CREATE INDEX idx_users_primary_college ON users(primary_college_id);
CREATE INDEX idx_users_anonymous_id ON users(anonymous_id);
CREATE INDEX idx_users_username ON users(username);

CREATE INDEX idx_communities_college ON communities(college_id);
CREATE INDEX idx_communities_city ON communities(city_id);
CREATE INDEX idx_community_members_user ON community_members(user_id);
CREATE INDEX idx_community_members_community ON community_members(community_id);

CREATE INDEX idx_posts_community ON posts(community_id);
CREATE INDEX idx_posts_user ON posts(user_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);

CREATE INDEX idx_likes_post ON likes(post_id);
CREATE INDEX idx_likes_user ON likes(user_id);

CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_events_community ON events(community_id);
CREATE INDEX idx_events_date ON events(event_date);

CREATE INDEX idx_stories_community ON stories(community_id);
CREATE INDEX idx_stories_expires_at ON stories(expires_at);

CREATE INDEX idx_anonymous_group_messages_chat ON anonymous_group_messages(chat_id);
CREATE INDEX idx_private_messages_chat ON private_messages(chat_id);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- =====================================================
-- REALTIME PUBLICATIONS
-- =====================================================

-- Enable realtime for chat tables
ALTER PUBLICATION supabase_realtime ADD TABLE anonymous_group_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE private_anonymous_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE private_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
