import { AuthService } from '@/services/auth.service';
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
            const { error: authError } = isSignUp
                ? await AuthService.signUp(email, password)
                : await AuthService.signInWithPassword(email, password);

            if (authError) {
                setError(authError.message);
            }
        } catch (e: any) {
            setError(e.message);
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
