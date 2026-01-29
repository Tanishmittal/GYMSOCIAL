import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { useNavigation } from '@/ui-state/navigation-context';
import { useEffect, useMemo, useState } from 'react';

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

    // Hide the global header
    useEffect(() => {
        setHideHeader(true);
        return () => setHideHeader(false);
    }, [setHideHeader]);

    useEffect(() => {
        const userId = user?.id;
        if (!userId) {
            setProfileLoading(false);
            return;
        }

        let mounted = true;
        (async () => {
            setProfileLoading(true);
            setProfileError(null);
            const res = await ProfileService.getProfileDetails(userId);
            if (!mounted) return;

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
            setProfileLoading(false);
        })();

        return () => {
            mounted = false;
        };
    }, [user?.id]);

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
        retryLoad,
        setHideHeader
    };
}
