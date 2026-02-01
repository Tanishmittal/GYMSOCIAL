import { ProfileService } from '@/services/profile.service';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

export function useUserProfilePage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const loadProfile = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const { data, error } = await ProfileService.getProfileDetails(id as string);
            if (data) {
                setUserData({
                    name: data.fullName,
                    username: data.username ? `@${data.username}` : '@',
                    avatar: data.avatarUrl,
                    title: data.title,
                    bio: data.bio,
                    followers: String(data.followersCount),
                    following: String(data.followingCount),
                    isVerified: data.isVerified,
                });
            }
        } catch (err: any) {
            console.error('Failed to load user profile:', err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    // Refresh on focus
    useFocusEffect(
        useCallback(() => {
            loadProfile();
        }, [loadProfile])
    );

    return {
        id,
        userData,
        loading,
        handleFollow: () => console.log('Follow', id),
        handleMessage: () => router.push({ pathname: '/messages/[id]', params: { id: id as string } }),
    };
}
