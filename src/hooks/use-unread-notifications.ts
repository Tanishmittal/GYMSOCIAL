import { useAuth } from '@/services/auth-context';
import { NotificationsService } from '@/services/notifications.service';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export function useUnreadNotifications() {
    const { user } = useAuth();
    const userId = user?.id;
    const [unread, setUnread] = useState<{ userId: string; count: number } | null>(null);
    const requestsRef = useRef({ latest: 0 });

    const refreshUnreadCount = useCallback(() => {
        if (!userId) return Promise.resolve();
        const requests = requestsRef.current;
        const request = ++requests.latest;
        return NotificationsService.getUnreadCount().then(({ count, error }) => {
            if (!error && request === requests.latest) setUnread({ userId, count });
        });
    }, [userId]);

    useEffect(() => {
        if (!userId) return;
        const requests = requestsRef.current;
        void refreshUnreadCount();

        let active = true;
        let cleanupFn: (() => void) | undefined;

        NotificationsService.subscribeToNotifications(userId, () => {
            refreshUnreadCount();
        }).then(cleanup => {
            if (active) cleanupFn = cleanup;
            else cleanup?.();
        });

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                refreshUnreadCount();
            }
        };

        const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            active = false;
            requests.latest++;
            if (cleanupFn) cleanupFn();
            appStateSubscription.remove();
        };
    }, [userId, refreshUnreadCount]);

    return { unreadCount: unread && unread.userId === userId ? unread.count : 0, refreshUnreadCount };
}
