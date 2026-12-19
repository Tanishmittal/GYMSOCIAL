import type { Session } from '@supabase/supabase-js';
import { openAuthSessionAsync } from 'expo-web-browser';
import { supabase } from './client';

let recoveryUserId: string | undefined;

supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') recoveryUserId = session?.user.id;
    if (!session || (recoveryUserId && session.user.id !== recoveryUserId)) recoveryUserId = undefined;
});

export const AuthService = {
    async requestPasswordReset(email: string, redirectTo: string) {
        return supabase.auth.resetPasswordForEmail(email, { redirectTo });
    },

    async openPasswordRecovery(url: string | null) {
        const fragment = url?.split('#')[1];
        if (fragment) {
            const params = new URLSearchParams(fragment);
            const accessToken = params.get('access_token');
            const refreshToken = params.get('refresh_token');
            if (params.get('type') === 'recovery' && accessToken && refreshToken) {
                const { data, error } = await supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                });
                if (error) return false;
                recoveryUserId = data.session?.user.id;
            }
        }
        const { data } = await supabase.auth.getSession();
        return Boolean(recoveryUserId && data.session?.user.id === recoveryUserId);
    },

    async updateRecoveredPassword(password: string) {
        const { data } = await supabase.auth.getSession();
        if (!recoveryUserId || data.session?.user.id !== recoveryUserId) {
            return { error: new Error('Request a new password reset link and try again.') };
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (!error) recoveryUserId = undefined;
        return { error };
    },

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

    async signInWithProvider(provider: 'google' | 'apple') {
        const redirectTo = 'gymsocial://auth/callback';
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider, options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error || !data.url) throw error ?? new Error('Could not open sign-in');
        const result = await openAuthSessionAsync(data.url, redirectTo);
        if (result.type !== 'success') return;
        const callback = new URL(result.url);
        if (callback.protocol !== 'gymsocial:' || callback.host !== 'auth' || callback.pathname !== '/callback') {
            throw new Error('Unexpected sign-in response');
        }
        const tokens = new URLSearchParams(callback.hash.slice(1));
        const access_token = tokens.get('access_token');
        const refresh_token = tokens.get('refresh_token');
        if (!access_token || !refresh_token) throw new Error('Sign-in incomplete. Please try again.');
        const session = await supabase.auth.setSession({ access_token, refresh_token });
        if (session.error) throw session.error;
    },

    async isProfileComplete(userId: string): Promise<boolean> {
        const { data, error } = await supabase
            .from('profiles')
            .select('username, full_name')
            .eq('id', userId)
            .maybeSingle();
        if (error) throw error;
        return !!(data?.username && data?.full_name);
    },

    async getAccountStatus(userId: string): Promise<{
        isComplete: boolean;
        deletedAt: string | null;
        scheduledDeletionAt: string | null;
    }> {
        const { data, error } = await supabase
            .from('profiles')
            .select('username, full_name, deleted_at, scheduled_deletion_at')
            .eq('id', userId)
            .maybeSingle();
        if (error) throw error;
        return {
            isComplete: !!(data?.username && data?.full_name),
            deletedAt: data?.deleted_at ?? null,
            scheduledDeletionAt: data?.scheduled_deletion_at ?? null,
        };
    },

    async requestAccountDeletion(): Promise<{
        deletedAt: string | null;
        scheduledDeletionAt: string | null;
        error: unknown | null;
    }> {
        try {
            const { data, error } = await supabase.rpc('request_account_deletion');
            if (error) return { deletedAt: null, scheduledDeletionAt: null, error };
            const payload = data as { deleted_at?: string; scheduled_deletion_at?: string } | null;
            return {
                deletedAt: payload?.deleted_at ?? null,
                scheduledDeletionAt: payload?.scheduled_deletion_at ?? null,
                error: null,
            };
        } catch (error) {
            return { deletedAt: null, scheduledDeletionAt: null, error };
        }
    },

    async reactivateAccount(): Promise<{ error: unknown | null }> {
        try {
            const { error } = await supabase.rpc('reactivate_account');
            return { error: error ?? null };
        } catch (error) {
            return { error };
        }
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
        }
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

        return { error: null };
    }
};
