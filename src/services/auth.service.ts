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

    async completeOnboarding(userId: string, profile: {
        full_name: string;
        username: string;
        avatar_url?: string;
        bio?: string;
        title?: string;
        is_trainer?: boolean;
    }) {
        return supabase.from('profiles').update(profile).eq('id', userId);
    }
};
