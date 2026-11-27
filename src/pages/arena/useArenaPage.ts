import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { FitnessService } from '@/services/fitness.service';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type ArenaTab = 'challenges' | 'events';

export function useArenaPage() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<ArenaTab>('challenges');
    const [searchQuery, setSearchQuery] = useState('');
    const [challenges, setChallenges] = useState<any[]>([]);
    const [userChallenges, setUserChallenges] = useState<any[]>([]);
    const [events, setEvents] = useState<any[]>([]);
    const [challengesError, setChallengesError] = useState(false);
    const [eventsError, setEventsError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [challengesRes, userChallengesRes, eventsRes] = await Promise.all([
                FitnessService.getChallenges(30),
                user?.id ? FitnessService.getUserChallenges(user.id) : Promise.resolve({ data: [] }),
                EventService.getEvents(30),
            ]);

            setChallengesError(!!challengesRes.error);
            if (challengesRes.data) setChallenges(challengesRes.data);
            if (userChallengesRes?.data) {
                setUserChallenges(userChallengesRes.data);
            }
            setEventsError(!!eventsRes.error);
            if (eventsRes.data) setEvents(eventsRes.data);
        } catch (error) {
            console.error('Error loading Arena data:', error);
            setChallengesError(true);
            setEventsError(true);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    const handleRefresh = () => {
        setRefreshing(true);
        loadData();
    };

    // Filter challenges based on search
    const filteredChallenges = challenges.filter((c) => {
        const matchesSearch = !searchQuery.trim() ||
            c.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.description?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
    });

    // Filter events based on search
    const filteredEvents = events.filter((e) => {
        const matchesSearch = !searchQuery.trim() ||
            e.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            e.gymName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            e.location?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesSearch;
    });

    const userJoinedIds = new Set(userChallenges.map((uc) => uc.challenge_id || uc.id));

    return {
        user,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        challenges: filteredChallenges,
        challengesError,
        userChallenges,
        userJoinedIds,
        events: filteredEvents,
        eventsError,
        loading,
        refreshing,
        handleRefresh,
    };
}
