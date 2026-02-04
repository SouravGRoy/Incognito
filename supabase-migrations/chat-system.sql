-- Chat System Database Schema
-- Run this in Supabase SQL Editor

-- ========================================
-- 1. CONVERSATIONS TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('private', 'anonymous_private', 'community_anonymous')),
  participant_1_id UUID REFERENCES users(id) ON DELETE CASCADE,
  participant_2_id UUID REFERENCES users(id) ON DELETE CASCADE,
  is_accepted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE, -- For 24h anonymous chats
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'waiting_reveal', 'expired'))
);

-- Indexes for conversations
CREATE INDEX IF NOT EXISTS idx_conversations_participant_1 ON conversations(participant_1_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_2 ON conversations(participant_2_id);
CREATE INDEX IF NOT EXISTS idx_conversations_community ON conversations(community_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_message ON conversations(last_message_at DESC);

-- ========================================
-- 2. MESSAGES TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT,
  image_url TEXT,
  is_anonymous BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE,
  replied_to_id UUID REFERENCES messages(id) ON DELETE SET NULL
);

-- Indexes for messages
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- ========================================
-- 3. COMMUNITY CHAT MESSAGES TABLE
-- ========================================
CREATE TABLE IF NOT EXISTS community_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for community chat
CREATE INDEX IF NOT EXISTS idx_community_chat_community ON community_chat_messages(community_id);
CREATE INDEX IF NOT EXISTS idx_community_chat_created_at ON community_chat_messages(created_at DESC);

-- ========================================
-- 4. CONVERSATION REVEALS TABLE
-- For tracking 24h anonymous chat reveal choices
-- ========================================
CREATE TABLE IF NOT EXISTS conversation_reveals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  choice TEXT NOT NULL CHECK (choice IN ('reveal', 'ignore')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(conversation_id, user_id)
);

-- ========================================
-- 5. STORAGE BUCKETS
-- ========================================
-- Create storage bucket for chat images (run in Supabase Storage UI or SQL)
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-images', 'chat-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policy: Allow authenticated users to upload
CREATE POLICY "Allow authenticated uploads to chat-images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-images');

-- Storage policy: Allow public read access
CREATE POLICY "Allow public read access to chat-images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'chat-images');

-- ========================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================

-- Enable RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_reveals ENABLE ROW LEVEL SECURITY;

-- Conversations: Users can only see their own conversations
CREATE POLICY "Users can view their conversations"
ON conversations FOR SELECT
TO authenticated
USING (
  auth.uid() = participant_1_id OR 
  auth.uid() = participant_2_id OR
  type = 'community_anonymous'
);

CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = participant_1_id OR 
  auth.uid() = participant_2_id
);

CREATE POLICY "Users can update their conversations"
ON conversations FOR UPDATE
TO authenticated
USING (
  auth.uid() = participant_1_id OR 
  auth.uid() = participant_2_id
);

-- Messages: Users can only see messages in their conversations
CREATE POLICY "Users can view messages in their conversations"
ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = messages.conversation_id
    AND (
      conversations.participant_1_id = auth.uid() OR
      conversations.participant_2_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can send messages in their conversations"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_id
    AND (
      conversations.participant_1_id = auth.uid() OR
      conversations.participant_2_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can update their own messages"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = auth.uid());

-- Community Chat: All community members can view and send
CREATE POLICY "Community members can view community chat"
ON community_chat_messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM community_members
    WHERE community_members.community_id = community_chat_messages.community_id
    AND community_members.user_id = auth.uid()
  )
);

CREATE POLICY "Community members can send messages"
ON community_chat_messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM community_members
    WHERE community_members.community_id = community_chat_messages.community_id
    AND community_members.user_id = auth.uid()
  )
);

-- Conversation Reveals: Users can only see their own choices
CREATE POLICY "Users can view their reveal choices"
ON conversation_reveals FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can create reveal choices"
ON conversation_reveals FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

-- ========================================
-- 7. FUNCTIONS
-- ========================================

-- Function to create anonymous 1-to-1 chat with 24h expiry
CREATE OR REPLACE FUNCTION create_anonymous_chat(
  p_community_id UUID,
  p_participant_1_id UUID,
  p_participant_2_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_conversation_id UUID;
BEGIN
  -- Create conversation with 24h expiry
  INSERT INTO conversations (
    community_id,
    type,
    participant_1_id,
    participant_2_id,
    is_accepted,
    expires_at
  ) VALUES (
    p_community_id,
    'anonymous_private',
    p_participant_1_id,
    p_participant_2_id,
    TRUE,
    NOW() + INTERVAL '24 hours'
  )
  RETURNING id INTO v_conversation_id;
  
  RETURN v_conversation_id;
END;
$$;

-- Function to check and cleanup expired anonymous chats
CREATE OR REPLACE FUNCTION cleanup_expired_chats()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Delete expired anonymous chats that haven't been revealed
  DELETE FROM conversations
  WHERE type = 'anonymous_private'
  AND expires_at < NOW()
  AND NOT EXISTS (
    SELECT 1 FROM conversation_reveals
    WHERE conversation_reveals.conversation_id = conversations.id
    AND conversation_reveals.choice = 'reveal'
  );
END;
$$;

-- ========================================
-- 8. TRIGGERS
-- ========================================

-- Trigger to update last_message_at on new message
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE conversations
  SET last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_conversation_timestamp
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION update_conversation_timestamp();

-- ========================================
-- COMPLETE! 
-- ========================================
-- Next steps:
-- 1. Test the schema by creating a conversation
-- 2. Set up realtime subscriptions in your app
-- 3. Create a cron job to run cleanup_expired_chats() daily
