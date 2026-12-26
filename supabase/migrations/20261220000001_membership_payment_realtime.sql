-- Supabase's realtime decoder can ignore publication column lists. Publish
-- only this ID-only table, with one current signal per gym and member.
BEGIN;
CREATE TABLE IF NOT EXISTS public.gym_payment_signals (
    id uuid PRIMARY KEY REFERENCES public.gym_membership_payments(id) ON DELETE CASCADE,
    gym_id uuid NOT NULL,
    user_id uuid NOT NULL,
    UNIQUE (gym_id, user_id)
);
ALTER TABLE public.gym_payment_signals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gym_payment_signals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.gym_payment_signals TO authenticated;
DROP POLICY IF EXISTS "Visible payment signals" ON public.gym_payment_signals;
CREATE POLICY "Visible payment signals" ON public.gym_payment_signals
    FOR SELECT TO authenticated USING (EXISTS (
        SELECT 1 FROM public.gym_membership_payments p
        WHERE p.id = gym_payment_signals.id AND p.gym_id = gym_payment_signals.gym_id
          AND p.user_id = gym_payment_signals.user_id
    ));

CREATE OR REPLACE FUNCTION public.emit_gym_payment_signal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.gym_payment_signals (id, gym_id, user_id)
    VALUES (NEW.id, NEW.gym_id, NEW.user_id)
    ON CONFLICT (gym_id, user_id) DO UPDATE SET id = EXCLUDED.id;
    RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.emit_gym_payment_signal() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS gym_payment_signal ON public.gym_membership_payments;
CREATE TRIGGER gym_payment_signal AFTER INSERT ON public.gym_membership_payments
    FOR EACH ROW EXECUTE FUNCTION public.emit_gym_payment_signal();

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
       AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime'
           AND schemaname = 'public' AND tablename = 'gym_payment_signals') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.gym_payment_signals;
    END IF;
END $$;
COMMIT;
