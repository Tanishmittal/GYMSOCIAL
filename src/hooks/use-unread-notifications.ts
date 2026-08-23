import { useAuth } from '@/services/auth-context';
import { NotificationsService } from '@/services/notifications.service';
import { useCallback, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export function useUnreadNotifications() {
    const { user } = useAuth();
    const [unreadCount, setUnreadCount] = useState<number>(0);

    const refreshUnreadCount = useCallback(async () => {
        if (!user?.id) {
            setUnreadCount(0);
            return;
        }
        const { count } = await NotificationsService.getUnreadCount();
        setUnreadCount(count);
    }, [user?.id]);

    useEffect(() => {
        refreshUnreadCount();

        if (!user?.id) return;

        let cleanupFn: (() => void) | undefined;

        NotificationsService.subscribeToNotifications(user.id, () => {
            refreshUnreadCount();
        }).then(cleanup => {
            cleanupFn = cleanup;
        });

        const handleAppStateChange = (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                refreshUnreadCount();
            }
        };

        const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            if (cleanupFn) cleanupFn();
            appStateSubscription.remove();
        };
    }, [user?.id, refreshUnreadCount]);

    return { unreadCount, refreshUnreadCount };
}
