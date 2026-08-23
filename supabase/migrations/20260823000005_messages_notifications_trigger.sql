-- ============================================================================
-- Migration: Direct Message Notifications - PostgreSQL Database Trigger
-- Date: 2026-08-23
-- Description: Automatically generates a notification in public.notifications
--              when a new direct message is inserted into public.messages.
-- ============================================================================

-- 1. Ensure messages is in realtime publication if publication exists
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

-- 2. Trigger Function: Direct Message Notification
CREATE OR REPLACE FUNCTION public.handle_message_notification()
RETURNS TRIGGER AS $$
DECLARE
    v_sender_name TEXT;
    v_sender_avatar TEXT;
    v_preview TEXT;
BEGIN
    -- Only trigger if sender and receiver are distinct
    IF NEW.sender_id IS NOT NULL AND NEW.receiver_id IS NOT NULL AND NEW.sender_id <> NEW.receiver_id THEN
        -- Get sender profile info
        SELECT COALESCE(full_name, username, 'Someone'), avatar_url
        INTO v_sender_name, v_sender_avatar
        FROM public.profiles
        WHERE id = NEW.sender_id;

        -- Format preview message
        IF NEW.content IS NOT NULL AND LENGTH(TRIM(NEW.content)) > 0 AND NEW.content <> '[image]' THEN
            v_preview := SUBSTRING(TRIM(NEW.content) FROM 1 FOR 40);
            IF LENGTH(TRIM(NEW.content)) > 40 THEN
                v_preview := v_preview || '...';
            END IF;
        ELSIF NEW.media_url IS NOT NULL OR NEW.content = '[image]' THEN
            v_preview := 'sent an image';
        ELSE
            v_preview := 'sent a message';
        END IF;

        -- Insert notification for the receiver
        INSERT INTO public.notifications (user_id, type, message, data, is_read)
        VALUES (
            NEW.receiver_id,
            'message',
            v_sender_name || ': ' || v_preview,
            jsonb_build_object(
                'senderId', NEW.sender_id,
                'messageId', NEW.id,
                'senderName', v_sender_name,
                'senderAvatar', v_sender_avatar,
                'type', 'direct_message'
            ),
            false
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_message_notification ON public.messages;
CREATE TRIGGER trg_message_notification
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.handle_message_notification();
