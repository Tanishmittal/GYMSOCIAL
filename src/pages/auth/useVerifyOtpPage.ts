import { AuthService } from '@/services/auth.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export function useVerifyOtpPage() {
    const router = useRouter();
    const { email } = useLocalSearchParams<{ email: string }>();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [timer, setTimer] = useState(60);

    const handleVerify = async (code: string) => {
        if (code.length < 6) return;

        setLoading(true);
        setError(null);
        try {
            const { error: authError } = await AuthService.verifyOtp(email, code);
            if (authError) {
                setError(authError.message);
            }
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (timer > 0) return;
        setLoading(true);
        await AuthService.signInWithOtp(email);
        setTimer(60);
        setLoading(false);
    };

    // Countdown timer effect
    useEffect(() => {
        if (timer > 0) {
            const interval = setInterval(() => setTimer(t => t - 1), 1000);
            return () => clearInterval(interval);
        }
    }, [timer]);

    return {
        email,
        loading,
        error,
        timer,
        handleVerify,
        handleResend,
        handleBack: () => router.back(),
    };
}
