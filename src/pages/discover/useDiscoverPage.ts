import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { LocationService } from '@/services/location.service';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { FollowableUser, Gym, Post, Profile, Workout } from '@/types';
import { haversineKm } from '@/utils/map-coords';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

export interface DiscoverEvent {
    id: string;
    title: string;
    description?: string;
    attendeeCount?: number;
}

export const FILTERS = ['All', 'Gyms', 'People', 'Workouts', 'Posts'] as const;
export type DiscoverFilter = (typeof FILTERS)[number];

export function useDiscoverPage() {
    const { user } = useAuth();
    const userId = user?.id;
    const router = useRouter();
    const { filter } = useLocalSearchParams<{ filter?: string }>();
    const [activeFilter, setActiveFilter] = useState<DiscoverFilter>(() => filter === 'People' ? 'People' : 'All');

    const [gyms, setGyms] = useState<Gym[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<FollowableUser[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
    const [featuredEvent, setFeaturedEvent] = useState<DiscoverEvent | null>(null);
    const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<{ gyms: Gym[], users: FollowableUser[] }>({ gyms: [], users: [] });
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    useFocusEffect(useCallback(() => {
        if (filter !== 'People') return;
        setActiveFilter('People');
        setSearchQuery('');
        router.setParams({ filter: '' });
    }, [filter, router]));

    const loadDiscoverData = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setIsRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const locationPromise = LocationService.getApproxLocation();
            const [gymsRes, usersRes, workoutsRes, postsRes, eventsRes, followingRes, approxLoc] = await Promise.all([
                locationPromise.then(loc => loc?.lat != null && loc?.lng != null
                    ? GymService.getNearbyGymsForLocation(loc.lat, loc.lng, 8)
                    : GymService.getNearbyGyms(8)),
                ProfileService.getSuggestedUsers(userId, 10),
                FitnessService.getPopularWorkouts(8),
                SocialService.getFeed(24),
                EventService.getEvents(1),
                userId ? SocialService.getFollowingUserIds(userId) : Promise.resolve({ data: new Set<string>(), error: null }),
                locationPromise,
            ]);

            if (gymsRes.data) {
                const formattedGyms = (gymsRes.data as any[]).map(g => ({
                    ...g,
                    imageUrl: g.image_url || g.imageUrl,
                    logoUrl: g.config?.logoUrl,
                    location: g.address || g.location,
                    rating: g.rating,
                    distance: g.distance,
                    tags: g.tags || []
                }));

                if (approxLoc?.lat != null && approxLoc?.lng != null) {
                    const userLat = approxLoc.lat;
                    const userLng = approxLoc.lng;
                    formattedGyms.sort((a, b) => {
                        const hasA = typeof a.latitude === 'number' && typeof a.longitude === 'number';
                        const hasB = typeof b.latitude === 'number' && typeof b.longitude === 'number';
                        if (hasA && hasB) {
                            return haversineKm(userLat, userLng, a.latitude, a.longitude)
                                - haversineKm(userLat, userLng, b.latitude, b.longitude);
                        }
                        if (hasA) return -1;
                        if (hasB) return 1;
                        return (b.rating || 0) - (a.rating || 0);
                    });
                }

                setGyms(formattedGyms.slice(0, 8));
            }

            if (usersRes.data) {
                setSuggestedUsers(usersRes.data);
            }

            if (workoutsRes.data) {
                setWorkouts((workoutsRes.data as any[]).map(w => ({
                    id: w.id,
                    title: w.title || w.name || 'Workout',
                    duration: w.duration || w.estimated_duration || '',
                    difficulty: w.difficulty || w.difficulty_level || '',
                    category: w.category || '',
                    image: w.image || w.imageUrl || '',
                    imageUrl: w.imageUrl || w.image || ''
                })));
            }

            if (postsRes.data) {
                setTrendingPosts(postsRes.data);
            }

            if (eventsRes.data && eventsRes.data.length > 0) {
                setFeaturedEvent(eventsRes.data[0]);
            } else {
                setFeaturedEvent(null);
            }

            if (followingRes.data) {
                setFollowingIds(new Set(followingRes.data));
            }
        } catch (error) {
            console.error('Failed to load discover data:', error);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    }, [userId]);

    useEffect(() => {
        const pendingLoad = setTimeout(() => {
            void loadDiscoverData();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [loadDiscoverData]);

    const handleRefresh = useCallback(() => {
        loadDiscoverData(true);
    }, [loadDiscoverData]);

    // Optimistic follow toggle with batch state
    const toggleFollow = useCallback(async (targetUserId: string) => {
        if (!userId || userId === targetUserId) return;

        const isCurrentlyFollowing = followingIds.has(targetUserId);
        const updatedSet = new Set(followingIds);

        if (isCurrentlyFollowing) {
            updatedSet.delete(targetUserId);
        } else {
            updatedSet.add(targetUserId);
        }
        setFollowingIds(updatedSet);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(targetUserId);
        if (error) {
            // Rollback on error
            setFollowingIds(new Set(followingIds));
        } else {
            setFollowingIds(prev => {
                const copy = new Set(prev);
                if (newState) copy.add(targetUserId);
                else copy.delete(targetUserId);
                return copy;
            });
        }
    }, [userId, followingIds]);

    const hasSearchQuery = Boolean(searchQuery.trim());
    const [searchFailed, setSearchFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [previousQuery, setPreviousQuery] = useState(searchQuery);
    if (previousQuery !== searchQuery) {
        setPreviousQuery(searchQuery);
        setSearchFailed(false);
        setIsSearching(hasSearchQuery);
        setSearchResults({ gyms: [], users: [] });
    }

    // Search effect with debounce
    useEffect(() => {
        if (!hasSearchQuery) return;
        let active = true;

        const handler = setTimeout(async () => {
            setIsSearching(true);
            try {
                const [gymsRes, profilesRes] = await Promise.all([
                    GymService.searchGyms(searchQuery),
                    ProfileService.searchUsers(searchQuery, userId)
                ]);

                if (gymsRes.error || profilesRes.error) throw gymsRes.error || profilesRes.error;
                if (active) setSearchResults({
                    gyms: (gymsRes.data || []).map((g: any) => ({
                        id: g.id,
                        name: g.name,
                        location: g.address || g.location || '',
                        rating: g.rating,
                        imageUrl: g.image_url || g.imageUrl || '',
                        distance: g.distance,
                        tags: g.tags || []
                    })),
                    users: (profilesRes.data || []).map((p: any) => ({
                        id: p.id,
                        name: p.full_name || p.username || 'User',
                        avatar: p.avatar_url || '',
                        username: p.username,
                        isTrainer: false,
                        mutualCount: 0
                    }))
                });
            } catch {
                if (active) setSearchFailed(true);
            } finally {
                if (active) setIsSearching(false);
            }
        }, 350);

        return () => {
            active = false;
            clearTimeout(handler);
        };
    }, [attempt, hasSearchQuery, searchQuery, userId]);

    const suggestedPeople: Profile[] = [
        ...suggestedUsers.map(u => ({
            ...u,
            isTrainer: false,
            isGymOwner: false,
            role: 'member' as const
        }))
    ].filter(p => p.id !== userId);

    return {
        activeFilter,
        setActiveFilter,
        gyms,
        suggestedUsers,
        suggestedPeople,
        workouts,
        trendingPosts,
        featuredEvent,
        followingIds,
        toggleFollow,
        searchQuery,
        setSearchQuery,
        searchResults,
        isSearching,
        searchFailed,
        retrySearch: () => { setSearchFailed(false); setIsSearching(true); setAttempt(n => n + 1); },
        loading,
        isRefreshing,
        refresh: handleRefresh
    };
}
