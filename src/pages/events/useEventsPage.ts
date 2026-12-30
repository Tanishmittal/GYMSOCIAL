import { Coords, haversineKm } from '@/utils/map-coords';
import * as Location from 'expo-location';
import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

const PAGE_SIZE = 30;

export function useEventsPage() {
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [events, setEvents] = useState<Awaited<ReturnType<typeof EventService.getEvents>>['data'] extends infer T ? NonNullable<T> : never>([]);
    const [eventsError, setEventsError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [filter, setFilter] = useState<'all' | 'today' | 'week' | 'going' | 'created' | 'nearby'>('all');

    const [position, setPosition] = useState<Coords | null>(null);
    const [locationMessage, setLocationMessage] = useState('');
    const selectNearby = async () => {
        setLocationMessage('');
        try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (permission.status !== 'granted') {
                setLocationMessage('Location permission is needed to find nearby events.');
                return;
            }
            const result = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            setPosition({ lat: result.coords.latitude, lng: result.coords.longitude });
            setFilter('nearby');
        } catch {
            setLocationMessage('Could not determine your location. Try again.');
        }
    };

    const userId = user?.id;
    const going = filter === 'going' && !!userId;
    const created = filter === 'created' && !!userId;
    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const result = created && userId
                ? await EventService.getCreatedEvents(userId, PAGE_SIZE)
                : going && userId
                    ? await EventService.getMyEvents(userId, PAGE_SIZE)
                    : await EventService.getEvents(PAGE_SIZE, 0, userId);
            setEventsError(!!result.error);
            if (result.data) {
                setEvents(result.data);
                setHasMore(result.data.length === PAGE_SIZE);
            }
        } catch {
            setEventsError(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [userId, going, created]);

    useFocusEffect(useCallback(() => { void loadData(); }, [loadData]));

    const loadMore = async () => {
        if (loadingMore || loading || !hasMore) return;
        setLoadingMore(true);
        try {
            const result = created && user?.id
                ? await EventService.getCreatedEvents(user.id, PAGE_SIZE, events.length)
                : going && user?.id
                    ? await EventService.getMyEvents(user.id, PAGE_SIZE, events.length)
                    : await EventService.getEvents(PAGE_SIZE, events.length, user?.id);
            if (result.error || !result.data) {
                setEventsError(true);
                return;
            }
            setEvents(previous => [...previous, ...result.data!.filter(item => !previous.some(e => e.id === item.id))]);
            setHasMore(result.data.length === PAGE_SIZE);
            setEventsError(false);
        } catch {
            setEventsError(true);
        } finally {
            setLoadingMore(false);
        }
    };

    // Search and filters cover the entire upcoming collection.
    useEffect(() => {
        if ((!searchQuery.trim() && filter === 'all') || !hasMore || loading || loadingMore || eventsError) return;
        const timer = setTimeout(() => { void loadMore(); }, 250);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchQuery, filter, hasMore, loading, loadingMore, eventsError]);

    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
    const q = searchQuery.trim().toLowerCase();
    const withDistance = events.map(event => ({
        ...event,
        distanceKm: position && event.coords
            ? haversineKm(position.lat, position.lng, event.coords.lat, event.coords.lng)
            : null,
    }));
    const filteredEvents = withDistance.filter(e => {
        const start = new Date(e.startsAt);
        const matches = !q || [e.title, e.gymName, e.location, e.description].some(value => value?.toLowerCase().includes(q));
        const nearby = e.distanceKm !== null && e.distanceKm <= 25;
        return matches && (filter === 'all' || (filter === 'going' && e.isAttending) || filter === 'created' || (filter === 'nearby' && nearby) ||
            (filter === 'today' && start < tomorrow) || (filter === 'week' && start < weekEnd));
    });
    if (filter === 'nearby') {
        filteredEvents.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
            || Date.parse(a.startsAt) - Date.parse(b.startsAt));
    }
    return {
        user, searchQuery, setSearchQuery, events: filteredEvents, eventsError, loading, refreshing,
        filter, setFilter, hasMore, loadingMore, loadMore, selectNearby, locationMessage,
        handleRefresh: () => { setRefreshing(true); void loadData(); },
    };
}
