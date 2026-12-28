import type { Session } from '@supabase/supabase-js';
import { openAuthSessionAsync } from 'expo-web-browser';
import { Platform } from 'react-native';
import { supabase } from './client';

const loadGoogleSignIn = () =>
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin');

let recoveryUserId: string | undefined;
let googleSignInConfigured = false;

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
        if (googleSignInConfigured) {
            try {
                const { GoogleSignin } = loadGoogleSignIn();
                await GoogleSignin.signOut();
            } catch {
                // Ignore native Google sign-out errors after clearing the Supabase session.
            }
        }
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
        const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
        if (provider === 'google' && Platform.OS === 'android' && webClientId) {
            const {
                GoogleSignin,
                isCancelledResponse,
                isErrorWithCode,
                isSuccessResponse,
                statusCodes,
            } = loadGoogleSignIn();
            if (!googleSignInConfigured) {
                GoogleSignin.configure({ webClientId });
                googleSignInConfigured = true;
            }
            try {
                await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
                const response = await GoogleSignin.signIn();
                if (isCancelledResponse(response)) return;
                if (!isSuccessResponse(response) || !response.data.idToken) {
                    throw new Error('Google sign-in did not return an ID token. Please try again.');
                }
                const { error } = await supabase.auth.signInWithIdToken({
                    provider: 'google',
                    token: response.data.idToken,
                });
                if (error) throw error;
                return;
            } catch (error) {
                if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) {
                    return;
                }
                console.error('[Google Sign-In]', error);
                throw new Error('Could not sign in with Google. Please try again.');
            }
        }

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

    async getAccountStatus(userId: string) {
        const { data, error } = await supabase
            .from('profiles')
            .select('username, full_name')
            .eq('id', userId)
            .maybeSingle();
        if (error) throw error;
        if (!data) {
            const { data: identity, error: authError } = await supabase.auth.getUser();
            if (authError) {
                if (authError.code === 'user_not_found' || authError.code === 'session_not_found') {
                    const { data: current } = await supabase.auth.getSession();
                    if (current.session?.user.id === userId) {
                        const result = await supabase.auth.signOut({ scope: 'local' });
                        if (result.error) throw result.error;
                    }
                }
                throw authError;
            }
            if (identity.user?.id !== userId) throw new Error('Session changed');
        }
        return { isComplete: !!(data?.username && data?.full_name) };
    },

    async hasAcceptedRules(userId: string) {
        const { data, error } = await supabase.from('community_acceptances')
            .select('version').eq('user_id', userId).eq('version', 1).maybeSingle();
        if (error) throw error;
        return data?.version === 1;
    },

    async acceptRules(userId: string) {
        const { error } = await supabase.from('community_acceptances')
            .upsert({ user_id: userId, version: 1 }, { onConflict: 'user_id,version', ignoreDuplicates: true });
        if (error) throw error;
    },

    async deleteMyAccount() {
        const { data, error } = await supabase.rpc('delete_my_account_now');
        if (error || data !== true) throw error ?? new Error('Deletion was not confirmed');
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
            age: number;
            dob: string;
        }
    ) {
        const { error: profileError } = await supabase.rpc('finish_profile', {
            p_profile: { ...profile, id: userId },
        });

        if (profileError) return { error: profileError };

        return { error: null };
    }
};
