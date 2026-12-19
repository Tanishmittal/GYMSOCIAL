import { ChatMessage, MessageService } from '@/services/message.service';
import { useEffect, useState } from 'react';

export function useConversation(userId?: string, partnerId?: string | null) {
    const key = userId && partnerId ? userId + '/' + partnerId : '';
    const [previous, setPrevious] = useState(key);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [cursor, setCursor] = useState<ChatMessage>();
    const [hasMore, setHasMore] = useState(false);
    const [busy, setBusy] = useState(Boolean(key));
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    if (key !== previous) {
        setPrevious(key);
        setMessages([]);
        setCursor(undefined);
        setHasMore(false);
        setBusy(Boolean(key));
        setFailed(false);
    }

    useEffect(() => {
        if (!userId || !partnerId) return;
        return MessageService.subscribeToMessages(userId, msg => {
            if (msg.sender_id !== partnerId || msg.receiver_id !== userId) return;
            setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
            void MessageService.acknowledgeMessages(userId, partnerId, [msg]);
        });
    }, [userId, partnerId]);

    useEffect(() => {
        if (!userId || !partnerId) return;
        let active = true;
        void MessageService.getMessages(userId, partnerId, cursor).then(page => {
            if (!active) return;
            setBusy(false);
            setFailed(Boolean(page.error));
            if (page.error) return;
            setHasMore(page.hasMore);
            setMessages(prev => {
                const ids = new Set(page.data.map(m => m.id));
                return [...page.data, ...prev.filter(m => !ids.has(m.id))];
            });
            void MessageService.acknowledgeMessages(userId, partnerId, page.data);
        });
        return () => { active = false; };
    }, [userId, partnerId, cursor, attempt]);

    function loadPage() {
        if (busy) return;
        setBusy(true);
        if (failed) setAttempt(n => n + 1);
        else setCursor(messages[0]);
    }
    return {
        messages, loading: busy && !cursor, failed,
        append: (msg: ChatMessage) => setMessages(prev => [...prev, msg]),
        history: { busy, loadPage, label: failed ? 'Could not load messages. Tap to retry.' : hasMore ? 'Load earlier messages' : '' },
    };
}
