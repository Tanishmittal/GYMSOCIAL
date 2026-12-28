import { DEFAULT_USER_TITLE } from '@/constants/config';
import { UserPR } from '@/types';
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
                id, full_name, username, avatar_url, title, bio, is_verified, is_trainer, specialties, certifications,
                followers:followers!following_id(count),
                following:followers!follower_id(count)
            `)
            .eq('id', userId)
            .single();

        if (error) return { error };

        // Type the response data with proper aggregate types
        const profileData = data as any;

        const user: any = {
            id: profileData.id,
            name: profileData.full_name || profileData.username || 'User',
            username: profileData.username || '',
            avatar: profileData.avatar_url || '',
            title: profileData.title || '',
            bio: profileData.bio || '',
            isVerified: profileData.is_verified ?? false,
            isTrainer: profileData.is_trainer ?? false,
            specialties: profileData.specialties || [],
            certifications: profileData.certifications || [],
        };

        // Extend User with follower counts (clean approach)
        const userWithCounts = {
            ...user,
            followers: extractCount(profileData.followers),
            following: extractCount(profileData.following),
        };

        return { data: userWithCounts, error: null };
    },

    async getMyFitnessProfile(userId: string) {
        const [profile, privateFields] = await Promise.all([
            ProfileService.getProfile(userId),
            supabase.rpc('my_fitness_profile'),
        ]);
        const fields = privateFields.data;
        if (profile.error || privateFields.error || fields?.id !== userId) {
            return { data: null, error: profile.error ?? privateFields.error ?? new Error('Profile unavailable') };
        }
        return {
            data: {
                ...profile.data,
                dob: fields.dob,
                age: fields.age,
                height: fields.height,
                weight: fields.weight,
                gender: fields.gender,
                activityLevel: fields.activity_level,
                fitnessGoal: fields.fitness_goal,
                equipmentAccess: fields.equipment_access,
                customCalorieTarget: fields.custom_calorie_target ?? null,
                customProteinTarget: fields.custom_protein_target ?? null,
                customCarbsTarget: fields.custom_carbs_target ?? null,
                customFatsTarget: fields.custom_fats_target ?? null,
            },
            error: null,
        };
    },

    async getProfileDetails(userId: string) {
        const [{ data, error }, followedGymsRes] = await Promise.all([
            supabase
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
                .single(),
            supabase
                .from('gym_followers')
                .select('gym_id', { count: 'exact', head: true })
                .eq('user_id', userId),
        ]);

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
            followingCount: extractCount(profileData.following) + (followedGymsRes.count ?? 0),
        };

        return { data: profile, error: null };
    },

    async updateProfile(userId: string, updates: any) {
        const { data, error } = await supabase
            .from('profiles')
            .update({
                full_name: updates.name,
                username: updates.username,
                title: updates.title,
                bio: updates.bio,
                avatar_url: updates.avatar,
                // Biometrics (Phase 40)
                age: updates.age,
                height: updates.height,
                weight: updates.weight,
                gender: updates.gender,
                activity_level: updates.activityLevel,
                fitness_goal: updates.fitnessGoal,
                equipment_access: updates.equipmentAccess,
                custom_calorie_target: updates.customCalorieTarget,
                custom_protein_target: updates.customProteinTarget,
                custom_carbs_target: updates.customCarbsTarget,
                custom_fats_target: updates.customFatsTarget,
            })
            .eq('id', userId)
            .select('id')
            .single();

        return { data, error };
    },

    async getSuggestedTagPeople(userId: string) {
        const { data, error } = await supabase.from('followers')
            .select('following:profiles!following_id(id, full_name, username, avatar_url)')
            .eq('follower_id', userId)
            .order('following_id')
            .limit(8);
        return {
            error,
            data: (data ?? []).flatMap(row => row.following ? [row.following] : []) as unknown as {
                id: string; full_name: string | null; username: string | null; avatar_url: string | null;
            }[],
        };
    },

    async searchUsers(query: string, currentUserId?: string, limit = 20) {
        if (!query.trim()) return { data: [], error: null };
        const clean = query.replace(/^@/, '').trim();

        if (!currentUserId) {
            const { data: { user } } = await supabase.auth.getUser();
            currentUserId = user?.id;
        }

        let dbQuery = supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url, is_trainer, title')
            .or(`full_name.ilike.%${clean}%,username.ilike.%${clean}%`);

        if (currentUserId) {
            dbQuery = dbQuery.neq('id', currentUserId);
        }

        const { data, error } = await dbQuery.limit(limit);

        return { data: data || [], error };
    },

    async getFeaturedTrainers(currentUserId?: string, limit = 10) {
        if (typeof currentUserId === 'number') {
            limit = currentUserId;
            currentUserId = undefined;
        }

        if (!currentUserId) {
            const { data: { user } } = await supabase.auth.getUser();
            currentUserId = user?.id;
        }

        let query = supabase
            .from('v_discovery_people')
            .select('*')
            .eq('is_trainer', true);

        if (currentUserId) {
            query = query.neq('id', currentUserId);
        }

        const { data, error } = await query.limit(limit);

        if (error) return { error };

        const trainers = (data || []).map(p => ({
            id: p.id,
            name: p.full_name || p.username || 'Trainer',
            avatar: p.avatar_url || '',
            specialty: p.specialty || 'Personal Trainer',
            followersCount: 0,
            isTrainer: true
        }));

        return { data: trainers, error: null };
    },

    async getSuggestedUsers(currentUserId?: string, limit = 5) {
        if (typeof currentUserId === 'number') {
            limit = currentUserId;
            currentUserId = undefined;
        }

        if (!currentUserId) {
            const { data: { user } } = await supabase.auth.getUser();
            currentUserId = user?.id;
        }

        let query = supabase
            .from('profiles')
            .select(`
                id,
                username,
                full_name,
                avatar_url,
                title,
                is_verified,
                followers:followers!following_id(count)
            `);

        if (currentUserId) {
            query = query.neq('id', currentUserId);
        }

        const { data, error } = await query.limit(limit);

        if (error) return { error };

        const users = (data || []).map((p: any) => ({
            id: p.id,
            name: p.full_name || p.username || 'User',
            username: p.username || '',
            full_name: p.full_name || '',
            avatar: p.avatar_url || '',
            avatar_url: p.avatar_url || '',
            isVerified: p.is_verified ?? false,
            followersCount: extractCount(p.followers),
            isTrainer: false,
            mutualCount: 0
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

    async getUserPRs(userId: string, range?: { from: string; until: string }) {
        let query = supabase
            .from('sets')
            .select(`
                id,
                weight,
                reps,
                created_at,
                exercise_log:exercise_logs!inner(
                    exercise_name,
                    session:workout_sessions!inner(user_id,id,ended_at)
                )
            `)
            .eq('is_pr', true)
            .eq('exercise_log.session.user_id', userId)
            .order('created_at', { ascending: false });
        if (range) {
            query = query.or(`and(ended_at.gte.${range.from},ended_at.lt.${range.until}),ended_at.is.null`, {
                referencedTable: 'exercise_log.session',
            });
        }
        const { data, error } = await query;
        if (error) return { error };

        const seen = new Set<string>();
        const prs: UserPR[] = (data || []).filter((item: any) => {
            const key = item.exercise_log.session.id + ':' + item.exercise_log.exercise_name.trim().toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        }).map((item: any) => ({
            sessionId: item.exercise_log.session.id,
            id: item.id || `${item.exercise_log?.exercise_name || 'pr'}-${item.created_at}`,
            exercise: item.exercise_log?.exercise_name || 'Exercise',
            value: String(item.weight ? Number(Number(item.weight).toFixed(2)) : item.reps),
            unit: item.weight ? 'kg' : 'reps',
            date: new Date(item.exercise_log.session.ended_at || item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
            created_at: item.exercise_log.session.ended_at || item.created_at,
        }));

        return { data: prs, error: null };
    },

    async getProgressPhotos(userId: string) {
        const { data, error } = await supabase
            .from('progress_photos')
            .select('id, photo_url, label, created_at')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (error) return { data: null, error };

        const photos = (data || []).map((p: { id: string; photo_url: string; label: string; created_at: string }) => ({
            id: p.id,
            image: p.photo_url,
            label: p.label || 'Progress',
            date: new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
        }));

        return { data: photos, error: null };
    },

    async addProgressPhoto(userId: string, imageUrl: string, label: string) {
        return await supabase
            .from('progress_photos')
            .insert({
                user_id: userId,
                photo_url: imageUrl,
                label: label
            })
            .select()
            .single();
    }
};
