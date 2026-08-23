-- Migration: Add media_url and media_type columns to public.messages
-- Allows sending images, videos, and media attachments in chat

DO $$ 
BEGIN
    IF to_regclass('public.messages') IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'messages' AND column_name = 'media_url'
        ) THEN
            ALTER TABLE public.messages ADD COLUMN media_url text;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'messages' AND column_name = 'media_type'
        ) THEN
            ALTER TABLE public.messages ADD COLUMN media_type text;
        END IF;
    END IF;
END $$;
