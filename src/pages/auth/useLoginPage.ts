import { AuthService } from '@/services/auth.service';
import { supabase } from '@/services/client';
import { getFriendlyErrorMessage } from '@/utils/error-handler';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

export function useLoginPage(initialMode?: 'login' | 'signup') {
    const params = useLocalSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(
        initialMode ? initialMode === 'signup' : params.mode === 'signup'
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [previousMode, setPreviousMode] = useState({ initialMode, routeMode: params.mode });
    if (previousMode.initialMode !== initialMode || previousMode.routeMode !== params.mode) {
        setPreviousMode({ initialMode, routeMode: params.mode });
        if (initialMode) {
            setIsSignUp(initialMode === 'signup');
        } else if (params.mode === 'signup') {
            setIsSignUp(true);
        } else if (params.mode === 'login') {
            setIsSignUp(false);
        }
    }

    const handleAuth = async () => {
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address');
            return;
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setError(null);
        setLoading(true);
        try {
            if (isSignUp) {
                const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                    email,
                    password,
                });

                if (signUpError) {
                    setError(getFriendlyErrorMessage(signUpError));
                    return;
                }

                // If Supabase didn't auto-create a session (e.g. email confirmation required or disabled), try logging in
                if (!signUpData.session) {
                    const { error: signInErr } = await AuthService.signInWithPassword(email, password);
                    if (signInErr) {
                        setError('Account created! Please check your email to verify your account, or sign in.');
                    }
                }
            } else {
                const { error: authError } = await AuthService.signInWithPassword(email, password);
                if (authError) {
                    setError(getFriendlyErrorMessage(authError));
                }
            }
        } catch (e: unknown) {
            console.error('[Auth Error]', e);
            setError(getFriendlyErrorMessage(e, 'Authentication failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const signIn = async (provider: 'google' | 'apple') => {
        if (loading) return;
        setError(null);
        setLoading(true);
        try {
            await AuthService.signInWithProvider(provider);
        } catch (error) {
            setError(getFriendlyErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };
    const handleGoogleLogin = () => signIn('google');
    const handleAppleLogin = () => signIn('apple');

    return {
        email,
        setEmail,
        password,
        setPassword,
        isSignUp,
        setIsSignUp,
        loading,
        error,
        setError,
        handleAuth,
        handleGoogleLogin,
        handleAppleLogin,
    };
}
