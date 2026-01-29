import { useAuth } from '@/services/auth-context';
import { AppNotification, NotificationsService } from '@/services/notifications.service';
import { useEffect, useState } from 'react';

export function useNotificationsPage() {
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AppNotification[]>([]);

    const loadNotifications = async () => {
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
    };

    useEffect(() => {
        if (authLoading) return;
        loadNotifications();
    }, [authLoading, user?.id]);

    return {
        user,
        authLoading,
        loading,
        error,
        items,
        retryLoad: loadNotifications,
    };
}
