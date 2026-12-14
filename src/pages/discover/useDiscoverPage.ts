import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { FollowableUser, Gym, Post, Profile, Trainer, Workout } from '@/types';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

export interface DiscoverChallenge {
    id: string;
    title: string;
    description?: string;
    participants?: number;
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
    const [trainers, setTrainers] = useState<Trainer[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<FollowableUser[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
    const [featuredChallenge, setFeaturedChallenge] = useState<DiscoverChallenge | null>(null);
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
            const [gymsRes, trainersRes, usersRes, workoutsRes, postsRes, challengesRes, followingRes] = await Promise.all([
                GymService.getNearbyGyms(8),
                ProfileService.getFeaturedTrainers(userId, 8),
                ProfileService.getSuggestedUsers(userId, 10),
                FitnessService.getPopularWorkouts(8),
                SocialService.getFeed(24),
                FitnessService.getChallenges(1),
                userId ? SocialService.getFollowingUserIds(userId) : Promise.resolve({ data: new Set<string>(), error: null })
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
                setGyms(formattedGyms);
            }

            if (trainersRes.data) {
                setTrainers(trainersRes.data.map(t => ({
                    ...t,
                    rating: (t as any).rating,
                    followersCount: t.followersCount ?? 0
                })));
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

            if (challengesRes.data && challengesRes.data.length > 0) {
                setFeaturedChallenge(challengesRes.data[0]);
            } else {
                setFeaturedChallenge(null);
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
                        isTrainer: p.is_trainer ?? false,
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
        ...trainers.map(t => ({
            ...t,
            isTrainer: true,
            isGymOwner: false,
            role: 'trainer' as const
        })),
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
        trainers,
        suggestedUsers,
        suggestedPeople,
        workouts,
        trendingPosts,
        featuredChallenge,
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
