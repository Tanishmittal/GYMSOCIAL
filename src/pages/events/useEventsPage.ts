import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export function useEventsPage() {
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [events, setEvents] = useState<any[]>([]);
    const [eventsError, setEventsError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const eventsRes = await EventService.getEvents(30);
            setEventsError(!!eventsRes.error);
            if (eventsRes.data) setEvents(eventsRes.data);
        } catch (error) {
            console.error('Error loading Events data:', error);
            setEventsError(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    const filteredEvents = events.filter((e) => {
        const q = searchQuery.trim().toLowerCase();
        return !q ||
            e.title?.toLowerCase().includes(q) ||
            e.gymName?.toLowerCase().includes(q) ||
            e.location?.toLowerCase().includes(q);
    });

    return {
        user,
        searchQuery,
        setSearchQuery,
        events: filteredEvents,
        eventsError,
        loading,
        refreshing,
        handleRefresh,
    };
}
