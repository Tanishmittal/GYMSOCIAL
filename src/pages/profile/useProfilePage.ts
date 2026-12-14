import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { SocialService } from '@/services/social.service';
import { useNavigation } from '@/ui-state/navigation-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

export type ProfileTabType = 'posts' | 'prs';

export interface UnifiedProfileData {
    id: string;
    name: string;
    username: string;
    avatar: string;
    title: string;
    bio: string;
    followers: string;
    following: string;
    isVerified?: boolean;
}

export function useProfilePage(targetUserId?: string) {
    const router = useRouter();
    const { setHideHeader } = useNavigation();
    const { user: authUser, loading: authLoading } = useAuth();

    const authUserId = authUser?.id;
    const effectiveUserId = targetUserId || authUserId || '';
    const isOwner = Boolean(authUserId && effectiveUserId === authUserId);

    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [profile, setProfile] = useState<UnifiedProfileData | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState<ProfileTabType>('posts');

    // Hide global header on tab focus
    useFocusEffect(
        useCallback(() => {
            if (!targetUserId) {
                setHideHeader(true);
            }
        }, [setHideHeader, targetUserId])
    );

    const loadProfile = useCallback(async (showSpinner = true) => {
        if (!effectiveUserId) {
            setProfileLoading(false);
            setProfile(null);
            return;
        }

        if (showSpinner) {
            setProfileLoading(true);
        }
        setProfileError(null);

        try {
            const [profileRes, followStatus] = await Promise.all([
                ProfileService.getProfileDetails(effectiveUserId),
                !isOwner && authUserId
                    ? SocialService.isFollowing(effectiveUserId)
                    : Promise.resolve(false),
            ]);

            setIsFollowing(followStatus);

            if (profileRes.error) {
                // @ts-ignore
                setProfileError(profileRes.error.message || 'Failed to load profile');
                setProfile(null);
            } else if (profileRes.data) {
                setProfile({
                    id: effectiveUserId,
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
            setProfileError(err.message || 'An unexpected error occurred');
        } finally {
            setProfileLoading(false);
        }
    }, [effectiveUserId, isOwner, authUserId]);

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadProfile(false);
        setRefreshing(false);
    }, [loadProfile]);

    // Refresh on focus
    useFocusEffect(
        useCallback(() => {
            loadProfile(true);
        }, [loadProfile])
    );

    const handleFollow = useCallback(async () => {
        if (!effectiveUserId || isOwner) return;
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(effectiveUserId);
        if (error) {
            setIsFollowing(wasFollowing);
        } else {
            setIsFollowing(newState);
            loadProfile(false);
        }
    }, [effectiveUserId, isOwner, isFollowing, loadProfile]);

    const handleMessage = useCallback(() => {
        if (!effectiveUserId) return;
        router.push({ pathname: '/messages/[id]', params: { id: effectiveUserId } });
    }, [effectiveUserId, router]);

    const headerUsername = useMemo(() => profile?.username ?? '@', [profile?.username]);

    const retryLoad = useCallback(() => {
        loadProfile(true);
    }, [loadProfile]);

    return {
        user: authUser,
        effectiveUserId,
        isOwner,
        isFollowing,
        authLoading,
        profileLoading,
        profileError,
        profile,
        headerUsername,
        refreshing,
        activeTab,
        setActiveTab,
        handleRefresh,
        retryLoad,
        handleFollow,
        handleMessage,
        setHideHeader,
    };
}
