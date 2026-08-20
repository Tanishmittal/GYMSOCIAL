import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export function useTrainerProfilePage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [trainer, setTrainer] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);

    useEffect(() => {
        if (!id) return;

        const loadTrainer = async () => {
            setLoading(true);
            try {
                const [profileRes, followStatus] = await Promise.all([
                    ProfileService.getProfile(id as string),
                    SocialService.isFollowing(id as string),
                ]);
                setIsFollowing(followStatus);
                if (!profileRes.error && profileRes.data) {
                    setTrainer(profileRes.data);
                }
            } catch (err) {
                console.error('Error loading trainer:', err);
            } finally {
                setLoading(false);
            }
        };

        loadTrainer();
    }, [id]);

    const handleFollow = async () => {
        if (!id) return;
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(id as string);
        if (error) {
            setIsFollowing(wasFollowing);
        } else {
            setIsFollowing(newState);
        }
    };

    return {
        id,
        trainer,
        loading,
        isFollowing,
        handleFollow,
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