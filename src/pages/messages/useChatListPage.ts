import { useAuth } from '@/services/auth-context';
import { ConversationItem, MessageService } from '@/services/message.service';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

export type ChatFilterType = 'all' | 'unread' | 'online';

export function useChatListPage() {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<ChatFilterType>('all');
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

    const totalUnreadCount = useMemo(() => {
        return conversations.reduce((acc, curr) => acc + (curr.unreadCount || 0), 0);
    }, [conversations]);

    const activeUsers = useMemo(() => {
        return conversations.slice(0, 10);
    }, [conversations]);

    const filtered = useMemo(() => {
        let list = conversations;

        if (filter === 'unread') {
            list = list.filter((c) => c.unreadCount > 0);
        } else if (filter === 'online') {
            list = list.filter((c) => c.user.isOnline);
        }

        const q = search.trim().toLowerCase();
        if (!q) return list;

        return list.filter((c) =>
            c.user.name.toLowerCase().includes(q) ||
            (c.user.username && c.user.username.toLowerCase().includes(q))
        );
    }, [conversations, search, filter]);

    return {
        user,
        authLoading,
        loading,
        error,
        conversations,
        filtered,
        filter,
        setFilter,
        totalUnreadCount,
        activeUsers,
        search,
        setSearch,
        retryLoad: loadConversations,
        navigateToChat: (id: string) => router.push(`/messages/${id}`),
        navigateToDiscover: () => router.push({ pathname: '/(tabs)/discover', params: { filter: 'People' } }),
        handleBack: () => router.back(),
    };
}

