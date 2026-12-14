import { useAuth } from '@/services/auth-context';
import { MessageService } from '@/services/message.service';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export function useUnreadMessages() {
    const { user } = useAuth();
    const userId = user?.id;
    const [unread, setUnread] = useState<{ userId: string; count: number } | null>(null);
    const requestsRef = useRef({ latest: 0 });

    const refreshUnreadCount = useCallback(() => {
        if (!userId) return Promise.resolve();
        const requests = requestsRef.current;
        const request = ++requests.latest;
        return MessageService.getUnreadMessagesCount(userId).then(({ count, error }) => {
            if (!error && request === requests.latest) setUnread({ userId, count });
        });
    }, [userId]);

    useEffect(() => {
        if (!userId) return;
        const requests = requestsRef.current;
        void refreshUnreadCount();

        const cleanupFn = MessageService.subscribeToUnreadCount(userId, () => {
            refreshUnreadCount();
        });

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                refreshUnreadCount();
            }
        };

        const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            requests.latest++;
            if (cleanupFn) cleanupFn();
            appStateSubscription.remove();
        };
    }, [userId, refreshUnreadCount]);

    return { unreadCount: unread && unread.userId === userId ? unread.count : 0, refreshUnreadCount };
}
