import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export function useAddReviewPage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const [rating, setRating] = useState(5);
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const promptLogin = () => {
        Alert.alert(
            'Sign in required',
            'Please log in to write a review.',
            [
                { text: 'Cancel', style: 'cancel', onPress: safelyBack },
                { text: 'Log In', onPress: () => router.replace('/(auth)/login') },
            ]
        );
    };

    // Reviewing requires an account; bounce logged-out visitors to login
    useEffect(() => {
        if (!user) promptLogin();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const handleSubmit = async () => {
        if (!id) return;
        if (!user) {
            promptLogin();
            return;
        }
        if (!content.trim()) {
            Alert.alert("Error", "Please write something in your review");
            return;
        }

        setIsLoading(true);
        try {
            const { error } = await GymService.submitReview(id as string, rating, content.trim());
            if (error) throw error;

            Alert.alert("Success", "Review submitted!", [
                { text: "OK", onPress: safelyBack }
            ]);
        } catch (err: any) {
            console.error('Error submitting review:', err);
            Alert.alert("Error", err.message || "Failed to submit review");
        } finally {
            setIsLoading(false);
        }
    };

    return {
        rating,
        setRating,
        content,
        setContent,
        handleSubmit,
        isLoading
    };
}
