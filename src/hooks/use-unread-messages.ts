import { useAuth } from '@/services/auth-context';
import { MessageService } from '@/services/message.service';
import { useCallback, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export function useUnreadMessages() {
    const { user } = useAuth();
    const [unreadCount, setUnreadCount] = useState<number>(0);

    const refreshUnreadCount = useCallback(async () => {
        if (!user?.id) {
            setUnreadCount(0);
            return;
        }
        const { count } = await MessageService.getUnreadMessagesCount(user.id);
        setUnreadCount(count);
    }, [user?.id]);

    useEffect(() => {
        refreshUnreadCount();

        if (!user?.id) return;

        const cleanupFn = MessageService.subscribeToUnreadCount(user.id, () => {
            refreshUnreadCount();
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
