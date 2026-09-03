import { AuthService } from '@/services/auth.service';
import { supabase } from '@/services/client';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

export function useLoginPage(initialMode?: 'login' | 'signup') {
    const params = useLocalSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(
        initialMode ? initialMode === 'signup' : params.mode === 'signup'
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (initialMode) {
            setIsSignUp(initialMode === 'signup');
        } else if (params.mode === 'signup') {
            setIsSignUp(true);
        } else if (params.mode === 'login') {
            setIsSignUp(false);
        }
    }, [initialMode, params.mode]);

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
                    setError(signUpError.message);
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
                    setError(authError.message);
                }
            }
        } catch (e: any) {
            setError(e.message || 'Authentication failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        const { error } = await AuthService.signInWithGoogle();
        if (error) setError(error.message);
        setLoading(false);
    };

    const handleAppleLogin = async () => {
        setLoading(true);
        const { error } = await AuthService.signInWithApple();
        if (error) setError(error.message);
        setLoading(false);
    };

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
