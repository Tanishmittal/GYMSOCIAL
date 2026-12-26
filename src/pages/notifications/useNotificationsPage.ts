import { useAuth } from '@/services/auth-context';
import { AppNotification, NotificationsService } from '@/services/notifications.service';
import { withTimeout } from '@/utils/with-timeout';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useNotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AppNotification[]>([]);

    const request = useRef(0);
    const loadNotifications = useCallback(async () => {
        const id = ++request.current;
        if (!user) {
            setLoading(false);
            setItems([]);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const res = await withTimeout(NotificationsService.listForCurrentUser(50));
            if (res.error) throw res.error;
            if (id === request.current) setItems(res.data ?? []);
        } catch {
            if (id === request.current) setError('Could not load notifications. Check your connection and retry.');
        } finally {
            if (id === request.current) setLoading(false);
        }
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
