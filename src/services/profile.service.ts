import { DEFAULT_USER_TITLE } from '@/constants/config';
import { User } from '@/types';
import { supabase } from './client';

/**
 * Type for Supabase count aggregate response
 */
interface CountAggregate {
    count: number;
}

/**
 * Helper to safely extract count from Supabase aggregate
 */
function extractCount(aggregate: CountAggregate[] | undefined): number {
    return aggregate?.[0]?.count ?? 0;
}

export interface ProfileDetails {
    id: string;
    username: string;
    fullName: string;
    avatarUrl: string;
    title: string;
    bio: string;
    isVerified: boolean;
    followersCount: number;
    followingCount: number;
}

export const ProfileService = {
    async getProfile(userId: string) {
        const { data, error } = await supabase
            .from('profiles')
            .select(`
                *,
                followers:followers!following_id(count),
                following:followers!follower_id(count)
            `)
            .eq('id', userId)
            .single();

        if (error) return { error };

        // Type the response data with proper aggregate types
        const profileData = data as {
            id: string;
            full_name: string | null;
            username: string | null;
            avatar_url: string | null;
            bio: string | null;
            is_verified: boolean | null;
            followers: CountAggregate[];
            following: CountAggregate[];
        };

        const user: User = {
            id: profileData.id,
            name: profileData.full_name || profileData.username || 'User',
            avatar: profileData.avatar_url || '',
            isVerified: profileData.is_verified ?? false,
            location: profileData.bio ?? undefined,
        };

        // Extend User with follower counts (clean approach)
        const userWithCounts = {
            ...user,
            followers: extractCount(profileData.followers),
            following: extractCount(profileData.following),
        };

        return { data: userWithCounts, error: null };
    },

    async getProfileDetails(userId: string) {
        const { data, error } = await supabase
            .from('profiles')
            .select(`
                id,
                username,
                full_name,
                avatar_url,
                bio,
                title,
                is_verified,
                followers:followers!following_id(count),
                following:followers!follower_id(count)
            `)
            .eq('id', userId)
            .single();

        if (error) return { error };

        // Type the response properly
        const profileData = data as {
            id: string;
            username: string | null;
            full_name: string | null;
            avatar_url: string | null;
            bio: string | null;
            title: string | null;
            is_verified: boolean | null;
            followers: CountAggregate[];
            following: CountAggregate[];
        };

        const profile: ProfileDetails = {
            id: profileData.id,
            username: profileData.username || '',
            fullName: profileData.full_name || profileData.username || 'User',
            avatarUrl: profileData.avatar_url || '',
            bio: profileData.bio || '',
            title: profileData.title || DEFAULT_USER_TITLE,
            isVerified: !!profileData.is_verified,
            followersCount: extractCount(profileData.followers),
            followingCount: extractCount(profileData.following),
        };

        return { data: profile, error: null };
    },

    async updateProfile(userId: string, updates: Partial<User>) {
        const { data, error } = await supabase
            .from('profiles')
            .update({
                full_name: updates.name,
                avatar_url: updates.avatar,
                is_verified: updates.isVerified
            })
            .eq('id', userId)
            .select()
            .single();

        return { data, error };
    },

    async searchUsers(query: string) {
        // Input validation
        if (query.length > 100) {
            return { data: [], error: new Error('Query too long') };
        }

        const { data, error } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url, is_trainer')
            .ilike('full_name', `%${query}%`)
            .limit(20);

        return { data, error };
    },

    async getFeaturedTrainers(limit = 10) {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url, title, is_verified')
            .eq('is_trainer', true)
            .limit(limit);

        if (error) return { error };

        const trainers = (data || []).map(p => ({
            id: p.id,
            name: p.full_name || p.username || 'Trainer',
            avatar: p.avatar_url || '',
            specialty: p.title || 'Personal Trainer',
            rating: 5.0 // Mock rating until we have a reviews table
        }));

        return { data: trainers, error: null };
    },

    async getSuggestedUsers(limit = 5) {
        const { data, error } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url')
            .limit(limit); // Logic could be improved based on mutual follows

        if (error) return { error };

        const users = (data || []).map(p => ({
            id: p.id,
            name: p.full_name || p.username || 'User',
            avatar: p.avatar_url || '',
            mutualCount: Math.floor(Math.random() * 20) // Placeholder
        }));

        return { data: users, error: null };
    },

    async getUserAchievements(userId: string) {
        const { data, error } = await supabase
            .from('user_achievements')
            .select('*')
            .eq('user_id', userId);

        return { data, error };
    },

    async getUserPRs(userId: string) {
        const { data, error } = await supabase
            .from('sets')
            .select(`
                weight,
                reps,
                created_at,
                exercise_log:exercise_logs!inner(
                    exercise_name,
                    session:workout_sessions!inner(user_id)
                )
            `)
            .eq('is_pr', true)
            .eq('exercise_log.session.user_id', userId)
            .order('created_at', { ascending: false });

        if (error) return { error };

        const prs = (data || []).map((item: any) => ({
            id: Math.random().toString(), // Adding temporary ID for keys
            exercise: item.exercise_log.exercise_name || 'Exercise',
            value: String(item.weight || item.reps),
            unit: item.weight ? 'lbs' : 'reps',
            date: new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }).toUpperCase()
        }));

        return { data: prs, error: null };
    }
};
