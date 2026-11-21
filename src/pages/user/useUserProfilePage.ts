import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

export function useUserProfilePage() {
    const { id } = useLocalSearchParams();
    const targetUserId = (Array.isArray(id) ? id[0] : id) || '';
    const router = useRouter();
    const { user: authUser } = useAuth();
    const isOwner = Boolean(authUser?.id && authUser.id === targetUserId);
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);

    const loadProfile = useCallback(async () => {
        if (!targetUserId) return;
        setLoading(true);
        try {
            const [profileRes, followStatus] = await Promise.all([
                ProfileService.getProfileDetails(targetUserId),
                SocialService.isFollowing(targetUserId)
            ]);

            setIsFollowing(followStatus);

            if (profileRes.data) {
                setUserData({
                    name: profileRes.data.fullName,
                    username: profileRes.data.username ? `@${profileRes.data.username}` : '@',
                    avatar: profileRes.data.avatarUrl,
                    title: profileRes.data.title,
                    bio: profileRes.data.bio,
                    followers: String(profileRes.data.followersCount),
                    following: String(profileRes.data.followingCount),
                    isVerified: profileRes.data.isVerified,
                });
            }
        } catch (err: any) {
            console.error('Failed to load user profile:', err);
        } finally {
            setLoading(false);
        }
    }, [targetUserId]);

    // Refresh on focus
    useFocusEffect(
        useCallback(() => {
            loadProfile();
        }, [loadProfile])
    );

    const handleFollow = async () => {
        if (!targetUserId) return;
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(targetUserId);
        if (error) {
            setIsFollowing(wasFollowing);
        } else {
            setIsFollowing(newState);
            loadProfile();
        }
    };

    return {
        id: targetUserId,
        userData,
        loading,
        isFollowing,
        isOwner,
        handleFollow,
        handleMessage: () => router.push({ pathname: '/messages/[id]', params: { id: targetUserId } }),
    };
}
