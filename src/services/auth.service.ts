import type { Session } from '@supabase/supabase-js';
import { supabase } from './client';

export const AuthService = {
    async signOut() {
        const { error } = await supabase.auth.signOut();
        return { error };
    },

    async getSession() {
        const { data, error } = await supabase.auth.getSession();
        return { session: data.session, error };
    },

    onAuthStateChange(callback: (session: Session | null) => void) {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            callback(session);
        });
        return subscription;
    },

    async signInWithOtp(email: string) {
        return supabase.auth.signInWithOtp({
            email,
        });
    },

    async signInWithPassword(email: string, password: string) {
        return supabase.auth.signInWithPassword({
            email,
            password,
        });
    },

    async signUp(email: string, password: string) {
        return supabase.auth.signUp({
            email,
            password,
        });
    },

    async verifyOtp(email: string, token: string) {
        return supabase.auth.verifyOtp({ email, token, type: 'email' });
    },

    async signInWithGoogle() {
        return supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: 'gymsocial://auth/callback' }
        });
    },

    async signInWithApple() {
        return supabase.auth.signInWithOAuth({
            provider: 'apple',
            options: { redirectTo: 'gymsocial://auth/callback' }
        });
    },

    async isProfileComplete(userId: string): Promise<boolean> {
        const { data } = await supabase
            .from('profiles')
            .select('username, full_name')
            .eq('id', userId)
            .maybeSingle();
        return !!(data?.username && data?.full_name);
    },

    async checkUsernameAvailable(username: string): Promise<boolean> {
        const { data } = await supabase
            .from('profiles')
            .select('id')
            .eq('username', username)
            .maybeSingle();
        return !data;
    },

    async completeOnboarding(
        userId: string,
        profile: {
            full_name: string;
            username: string;
            avatar_url?: string;
            bio?: string;
            title?: string;
            is_trainer?: boolean;
            age?: number;
            dob?: string;
        },
        goals?: string[]
    ) {
        const profileData: Record<string, any> = {
            id: userId,
            full_name: profile.full_name,
            username: profile.username,
        };

        if (profile.avatar_url !== undefined) profileData.avatar_url = profile.avatar_url;
        if (profile.bio !== undefined) profileData.bio = profile.bio;
        if (profile.title !== undefined) profileData.title = profile.title;
        if (profile.is_trainer !== undefined) profileData.is_trainer = profile.is_trainer;
        if (typeof profile.age === 'number') profileData.age = profile.age;
        if (profile.dob) profileData.dob = profile.dob;

        const { error: profileError } = await supabase
            .from('profiles')
            .upsert(profileData);

        if (profileError) return { error: profileError };

        if (goals && goals.length > 0) {
            const goalRecords = goals.map(goalId => ({
                user_id: userId,
                goal_type: goalId,
                target_value: 100,
                current_value: 0,
            }));
            const { error: goalsError } = await supabase.from('user_goals').insert(goalRecords);
            if (goalsError) return { error: goalsError };
        }

        return { error: null };
    }
};
