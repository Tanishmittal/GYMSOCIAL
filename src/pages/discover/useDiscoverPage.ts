import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { FollowableUser, Gym, Post, Trainer, Workout } from '@/types';
import { useEffect, useState } from 'react';

export const FILTERS = ['All', 'Gyms', 'Trainers', 'Workouts', 'People', 'Posts'];
export const QUICK_INTENTS = ['Today', 'Nearby', 'Online', '$ Friendly'];

export function useDiscoverPage() {
    const [activeFilter, setActiveFilter] = useState('All');
    const [activeIntent, setActiveIntent] = useState('Today');

    const [gyms, setGyms] = useState<Gym[]>([]);
    const [trainers, setTrainers] = useState<Trainer[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<FollowableUser[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDiscoverData = async () => {
            setLoading(true);
            try {
                const [gymsRes, trainersRes, usersRes, workoutsRes, postsRes] = await Promise.all([
                    GymService.getNearbyGyms(5),
                    ProfileService.getFeaturedTrainers(5),
                    ProfileService.getSuggestedUsers(3),
                    FitnessService.getPopularWorkouts(5),
                    SocialService.getFeed(6)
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
    }, []);

    return {
        activeFilter,
        setActiveFilter,
        activeIntent,
        setActiveIntent,
        gyms,
        trainers,
        suggestedUsers,
        workouts,
        trendingPosts,
        loading
    };
}
