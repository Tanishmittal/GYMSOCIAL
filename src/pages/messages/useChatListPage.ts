import { useAuth } from '@/services/auth-context';
import { ConversationItem, MessageService } from '@/services/message.service';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function useChatListPage() {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [conversations, setConversations] = useState<ConversationItem[]>([]);

    const loadConversations = useCallback(async (showLoadingSpinner = true) => {
        if (!user) {
            setLoading(false);
            setConversations([]);
            return;
        }

        if (showLoadingSpinner) {
            setLoading(true);
        }
        setError(null);
        const res = await MessageService.listConversations(200);

        if (res.error) {
            // @ts-ignore
            setError(res.error.message || 'Failed to load messages');
            if (showLoadingSpinner) setConversations([]);
        } else {
            setConversations(res.data ?? []);
        }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        if (authLoading) return;
        loadConversations(true);

        if (!user?.id) return;

        const cleanup = MessageService.subscribeToUnreadCount(user.id, () => {
            loadConversations(false);
        });

        return () => {
            if (cleanup) cleanup();
        };
    }, [authLoading, user?.id, loadConversations]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return conversations;
        return conversations.filter((c) => c.user.name.toLowerCase().includes(q));
    }, [conversations, search]);

    return {
        user,
        authLoading,
        loading,
        error,
        conversations,
        filtered,
        search,
        setSearch,
        retryLoad: loadConversations,
        navigateToChat: (id: string) => router.push(`/messages/${id}`),
        handleBack: () => router.back(),
    };
}
