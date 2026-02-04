-- Fix RLS policies to allow users to delete their own conversations

-- Drop existing delete policy if it exists
DROP POLICY IF EXISTS "Users can delete their conversations" ON conversations;

-- Create new delete policy
CREATE POLICY "Users can delete their conversations"
  ON conversations FOR DELETE
  USING (
    participant_1_id = auth.uid() OR participant_2_id = auth.uid()
  );

-- Also ensure messages can be deleted
DROP POLICY IF EXISTS "Users can delete their messages" ON messages;

CREATE POLICY "Users can delete their messages"
  ON messages FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (
        conversations.participant_1_id = auth.uid()
        OR conversations.participant_2_id = auth.uid()
      )
    )
  );
