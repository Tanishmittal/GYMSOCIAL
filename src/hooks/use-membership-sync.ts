// Intentionally paused in V1. Preserve this implementation. See docs/gym-subscriptions.md.
import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { supabase } from '@/services/client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useId } from 'react';
import { AppState } from 'react-native';

// Fetch authoritative rows after changes, including related plans and payments.
export function useMembershipSync(column: 'gym_id' | 'user_id', id: string | undefined,
    refresh: () => Promise<void>) {
    const instance = useId();
    useFocusEffect(useCallback(() => {
        if (!GYM_SUBSCRIPTIONS_ENABLED || !id) return;
        let active = true;
        let running = false;
        let queued = false;
        let timer: ReturnType<typeof setTimeout>;
        const sync = async () => {
            if (!active || AppState.currentState !== 'active') return;
            if (running) {
                queued = true;
                return;
            }
            running = true;
            try {
                await refresh();
            } finally {
                running = false;
                if (queued) {
                    queued = false;
                    schedule();
                }
            }
        };
        const schedule = () => {
            clearTimeout(timer);
            if (active) timer = setTimeout(() => void sync(), 250);
        };
        const filter = column + '=eq.' + id;
        const topic = 'membership-' + column + '-' + id + '-' + instance;
        const channel = id ? supabase.channel(topic)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'gym_members', filter }, schedule)
            .subscribe() : null;
        const payments = id ? supabase.channel(topic + '-payments')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'gym_payment_signals', filter }, schedule)
            .subscribe() : null;
        void sync();
        const foreground = AppState.addEventListener('change', state => {
            if (state === 'active') schedule();
        });
        // Catch missed events and changes from term boundaries without background polling.
        const fallback = setInterval(() => void sync(), 30000);
        return () => {
            active = false;
            clearTimeout(timer);
            clearInterval(fallback);
            foreground.remove();
            if (channel) void supabase.removeChannel(channel);
            if (payments) void supabase.removeChannel(payments);
        };
    }, [column, id, instance, refresh]));
}
