-- Add deleted_by column to messages table
-- This stores an array of user IDs who have deleted this message
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS deleted_by UUID[] DEFAULT '{}';

-- Add deleted_by column to community_chat_messages table
ALTER TABLE community_chat_messages
ADD COLUMN IF NOT EXISTS deleted_by UUID[] DEFAULT '{}';

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_messages_deleted_by ON messages USING GIN (deleted_by);
CREATE INDEX IF NOT EXISTS idx_community_chat_messages_deleted_by ON community_chat_messages USING GIN (deleted_by);
