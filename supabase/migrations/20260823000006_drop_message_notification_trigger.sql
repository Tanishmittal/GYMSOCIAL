-- ============================================================================
-- Migration: Drop Message Notification Database Trigger & Cleanup
-- Date: 2026-08-23
-- Description: Drops the duplicate message notification trigger on public.messages
--              so chat messages only alert via the Direct Messages (Paperplane) badge
--              and removes any existing message notifications from public.notifications.
-- ============================================================================

-- 1. Drop the messages notification trigger and function
DROP TRIGGER IF EXISTS trg_message_notification ON public.messages;
DROP FUNCTION IF EXISTS public.handle_message_notification();

-- 2. Clean up any message-type notification rows from notifications table
DELETE FROM public.notifications WHERE type = 'message' OR data->>'type' = 'direct_message';

-- 3. Ensure messages table remains in supabase_realtime publication for instant DM badging & chat
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND tablename = 'messages'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
        END IF;
    END IF;
END $$;
