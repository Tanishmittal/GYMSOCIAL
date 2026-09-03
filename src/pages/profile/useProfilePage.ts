import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { useNavigation } from '@/ui-state/navigation-context';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

export function useProfilePage() {
    const { setHideHeader } = useNavigation();
    const { user, loading: authLoading } = useAuth();
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [profile, setProfile] = useState<{
        name: string;
        username: string;
        avatar: string;
        title: string;
        bio: string;
        followers: string;
        following: string;
        isVerified?: boolean;
    } | null>(null);

    // Hide the global header on focus
    useFocusEffect(
        useCallback(() => {
            setHideHeader(true);
        }, [setHideHeader])
    );

    const loadProfile = useCallback(async () => {
        const userId = user?.id;
        if (!userId) {
            setProfileLoading(false);
            return;
        }

        setProfileLoading(true);
        setProfileError(null);

        try {
            const res = await ProfileService.getProfileDetails(userId);
            if (res.error) {
                // @ts-ignore
                setProfileError(res.error.message || 'Failed to load profile');
                setProfile(null);
            } else if (res.data) {
                setProfile({
                    name: res.data.fullName,
                    username: res.data.username ? `@${res.data.username}` : '@',
                    avatar: res.data.avatarUrl,
                    title: res.data.title,
                    bio: res.data.bio,
                    followers: String(res.data.followersCount),
                    following: String(res.data.followingCount),
                    isVerified: res.data.isVerified,
                });
            }
        } catch (err: any) {
            setProfileError(err.message || 'An unexpected error occurred');
        } finally {
            setProfileLoading(false);
        }
    }, [user?.id]);

    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        await loadProfile();
        setRefreshing(false);
    }, [loadProfile]);

    // Refresh on focus
    useFocusEffect(
        useCallback(() => {
            loadProfile();
        }, [loadProfile])
    );

    const headerUsername = useMemo(() => profile?.username ?? '@', [profile?.username]);

    const retryLoad = () => {
        setProfileLoading(true);
        setProfileError(null);
        setProfile(null);
    };

    return {
        user,
        authLoading,
        profileLoading,
        profileError,
        profile,
        headerUsername,
        refreshing,
        handleRefresh,
        retryLoad,
        setHideHeader
    };
}

