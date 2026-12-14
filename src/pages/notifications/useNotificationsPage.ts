import { useAuth } from '@/services/auth-context';
import { AppNotification, NotificationsService } from '@/services/notifications.service';
import { useCallback, useEffect, useState } from 'react';

export function useNotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AppNotification[]>([]);

    const loadNotifications = useCallback(async () => {
        if (!user) {
            setLoading(false);
            setItems([]);
            return;
        }

        setLoading(true);
        setError(null);
        const res = await NotificationsService.listForCurrentUser(50);

        if (res.error) {
            // @ts-ignore
            setError(res.error.message || 'Failed to load notifications');
            setItems([]);
        } else {
            setItems(res.data ?? []);
        }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        if (authLoading) return;
        const pendingLoad = setTimeout(() => {
            void loadNotifications();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [authLoading, loadNotifications]);

    useEffect(() => {
        if (!user?.id) return;

        const unsubscribe = NotificationsService.subscribeToNotifications(user.id, () => {
            loadNotifications();
        });

        return () => {
            unsubscribe.then((cleanup) => cleanup && cleanup());
        };
    }, [user?.id, loadNotifications]);

    return {
        user,
        authLoading,
        loading,
        error,
        items,
        retryLoad: loadNotifications,
    };
}
