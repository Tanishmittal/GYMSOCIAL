import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export function useAddReviewPage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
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

    const handleSubmit = async () => {
        if (!id) return;
        if (!content.trim()) {
            Alert.alert("Error", "Please write something in your review");
            return;
        }

        setIsLoading(true);
        try {
            const { error } = await GymService.submitReview(id as string, rating, content);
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
