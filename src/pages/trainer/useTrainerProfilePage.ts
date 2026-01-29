import { ProfileService } from '@/services/profile.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export function useTrainerProfilePage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [trainer, setTrainer] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;

        const loadTrainer = async () => {
            setLoading(true);
            try {
                const { data, error } = await ProfileService.getProfile(id as string);
                if (!error && data) {
                    setTrainer(data);
                }
            } catch (err) {
                console.error('Error loading trainer:', err);
            } finally {
                setLoading(false);
            }
        };

        loadTrainer();
    }, [id]);

    return {
        id,
        trainer,
        loading,
        handleFollow: () => console.log('Follow Trainer', id),
        handleBook: () => router.push({ pathname: '/book-gym', params: { trainer: id as string } }),
        handleBack: () => {
            if (router.canGoBack()) {
                router.back();
            } else {
                router.replace('/');
            }
        },
    };
}
