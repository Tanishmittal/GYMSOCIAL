import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { FollowableUser, Gym, Post, Trainer, Workout } from '@/types';
import { useEffect, useState } from 'react';

export const FILTERS = ['All', 'Gyms', 'People', 'Workouts', 'Posts'];
export const QUICK_INTENTS = ['Today', 'Nearby', 'Online', '$ Friendly'];

export function useDiscoverPage() {
    const [activeFilter, setActiveFilter] = useState('All');
    const [activeIntent, setActiveIntent] = useState('Today');

    const [gyms, setGyms] = useState<Gym[]>([]);
    const [trainers, setTrainers] = useState<Trainer[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<FollowableUser[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<{ gyms: Gym[], users: FollowableUser[] }>({ gyms: [], users: [] });
    const [loading, setLoading] = useState(true);
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        const loadDiscoverData = async () => {
            setLoading(true);
            try {
                // trendingPosts: fetch 24 for a good explore grid
                const [gymsRes, trainersRes, usersRes, workoutsRes, postsRes] = await Promise.all([
                    GymService.getNearbyGyms(8),
                    ProfileService.getFeaturedTrainers(8),
                    ProfileService.getSuggestedUsers(10),
                    FitnessService.getPopularWorkouts(8),
                    SocialService.getFeed(24)
                ]);

                if (gymsRes.data) {
                    const formattedGyms = (gymsRes.data as any[]).map(g => ({
                        ...g,
                        imageUrl: g.image_url || g.imageUrl,
                        logoUrl: g.config?.logoUrl,
                        location: g.address || g.location
                    }));
                    setGyms(formattedGyms);
                }
                if (trainersRes.data) setTrainers(trainersRes.data);
                if (usersRes.data) setSuggestedUsers(usersRes.data);
                if (workoutsRes.data) setWorkouts(workoutsRes.data);
                if (postsRes.data) setTrendingPosts(postsRes.data);
            } catch (error) {
                console.error('Failed to load discover data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadDiscoverData();
    }, [activeIntent]); // Reload on intent change

    // Search effect with debounce
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults({ gyms: [], users: [] });
            setIsSearching(false);
            return;
        }

        const handler = setTimeout(async () => {
            setIsSearching(true);
            try {
                const [gymsRes, profilesRes] = await Promise.all([
                    GymService.searchGyms(searchQuery),
                    ProfileService.searchUsers(searchQuery)
                ]);

                setSearchResults({
                    gyms: gymsRes.data || [],
                    users: (profilesRes.data || []).map((p: any) => ({
                        id: p.id,
                        name: p.full_name || p.username || 'User',
                        avatar: p.avatar_url,
                        username: p.username
                    }))
                });
            } catch (err) {
                console.error('Search failed:', err);
            } finally {
                setIsSearching(false);
            }
        }, 400);

        return () => clearTimeout(handler);
    }, [searchQuery]);

    const suggestedPeople: Profile[] = [
        ...trainers.map(t => ({
            ...t,
            isTrainer: true,
            isGymOwner: false,
            role: 'trainer' as any
        })),
        ...suggestedUsers.map(u => ({
            ...u,
            isTrainer: false,
            isGymOwner: false,
            role: 'member' as any
        }))
    ];

    return {
        activeFilter,
        setActiveFilter,
        activeIntent,
        setActiveIntent,
        gyms,
        trainers,
        suggestedUsers,
        suggestedPeople,
        workouts,
        trendingPosts,
        searchQuery,
        setSearchQuery,
        searchResults,
        isSearching,
        loading
    };
}
