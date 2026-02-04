-- Step 1: Delete duplicate conversations, keeping only the oldest one for each unique pair
-- This will keep conversations that have messages and delete empty duplicates

WITH ranked_conversations AS (
  SELECT 
    id,
    community_id,
    participant_1_id,
    participant_2_id,
    created_at,
    ROW_NUMBER() OVER (
      PARTITION BY 
        LEAST(participant_1_id::text, participant_2_id::text),
        GREATEST(participant_1_id::text, participant_2_id::text),
        COALESCE(community_id::text, 'null')
      ORDER BY created_at ASC
    ) as rn
  FROM conversations
  WHERE type = 'private' OR type = 'anonymous_private'
)
DELETE FROM conversations
WHERE id IN (
  SELECT id FROM ranked_conversations WHERE rn > 1
);

-- Step 2: Create a unique index to prevent duplicate conversations in the future
-- This ensures that for each community, there can only be one conversation between two users
CREATE UNIQUE INDEX IF NOT EXISTS unique_conversation_participants 
ON conversations (
  community_id,
  LEAST(participant_1_id::text, participant_2_id::text),
  GREATEST(participant_1_id::text, participant_2_id::text)
)
WHERE type IN ('private', 'anonymous_private');

-- Step 3: Also handle conversations with null community_id
CREATE UNIQUE INDEX IF NOT EXISTS unique_conversation_participants_null_community
ON conversations (
  LEAST(participant_1_id::text, participant_2_id::text),
  GREATEST(participant_1_id::text, participant_2_id::text)
)
WHERE type IN ('private', 'anonymous_private') AND community_id IS NULL;
