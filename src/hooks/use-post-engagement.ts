import { supabase } from '@/services/client';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

type Listener = (postId?: string) => void;
const listeners = new Set<Listener>();
let channel: ReturnType<typeof supabase.channel> | undefined;

function listen(listener: Listener) {
    listeners.add(listener);
    if (!channel) {
        const notify = (payload: { new: Record<string, unknown>; old: Record<string, unknown> }) => {
            const id = payload.new?.post_id ?? payload.old?.post_id;
            // Delete events may contain only the primary key.
            for (const fn of listeners) fn(typeof id === 'string' ? id : undefined);
        };
        channel = supabase.channel('post-engagement')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, notify)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, notify)
            .subscribe(status => {
                if (status === 'SUBSCRIBED') for (const fn of listeners) fn();
            });
    }
    return () => {
        listeners.delete(listener);
        if (!listeners.size && channel) {
            const previous = channel;
            channel = undefined;
            void supabase.removeChannel(previous);
        }
    };
}

export function usePostEngagement(postId: string, enabled: boolean) {
    const [counts, setCounts] = useState<{ id: string; likes: number; comments: number } | null>(null);
    const version = useRef(0);
    useEffect(() => {
        if (!enabled) return;
        let active = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const refresh = () => {
            clearTimeout(timer);
            const request = ++version.current;
            timer = setTimeout(() => {
                void Promise.all([
                    supabase.from('post_likes').select('post_id', { count: 'exact', head: true }).eq('post_id', postId),
                    supabase.from('post_comments').select('id', { count: 'exact', head: true }).eq('post_id', postId),
                ]).then(([likes, comments]) => {
                    if (active && request === version.current && !likes.error && !comments.error) {
                        setCounts({ id: postId, likes: likes.count ?? 0, comments: comments.count ?? 0 });
                    }
                }).catch(() => undefined);
            }, 250);
        };
        const stop = listen(id => { if (!id || id === postId) refresh(); });
        const app = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
        refresh();
        return () => { active = false; clearTimeout(timer); stop(); app.remove(); };
    }, [postId, enabled]);
    return counts?.id === postId ? counts : null;
}
