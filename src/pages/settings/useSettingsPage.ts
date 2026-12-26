import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

interface MutedUser {
    muted_user_id: string;
    muted_profile: { full_name: string | null; username: string | null } | null;
}

export function useSettingsPage() {
    const { user } = useAuth();
    const userId = user?.id;
    const focused = useIsFocused();
    const [mutedUsers, setMutedUsers] = useState<MutedUser[]>([]);
    const [mutedUsersLoading, setMutedUsersLoading] = useState(true);
    const [muteError, setMuteError] = useState('');
    const [unmuting, setUnmuting] = useState<string | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);

    useEffect(() => {
        if (!userId || !focused) return;
        let active = true;
        const fetchMutedUsers = async () => {
            setMuteError('');
            setMutedUsersLoading(true);
            try {
                const { data, error } = await SocialService.getMutedUsers(userId);
                if (error) throw error;
                if (active) setMutedUsers(data || []);
            } catch {
                if (active) setMuteError('Could not load muted users.');
            } finally {
                if (active) setMutedUsersLoading(false);
            }
        };
        void fetchMutedUsers();
        return () => { active = false; };
    }, [userId, loadAttempt, focused]);

    const loadMutedUsers = () => {
        setMuteError('');
        setMutedUsersLoading(true);
        setLoadAttempt(previous => previous + 1);
    };

    const unmute = async (id: string) => {
        if (unmuting) return;
        setUnmuting(id);
        setMuteError('');
        try {
            const { error } = await SocialService.unmuteUser(id);
            if (error) throw error;
            setMutedUsers(previous => previous.filter(item => item.muted_user_id !== id));
        } catch {
            setMuteError('Could not unmute this account.');
        } finally {
            setUnmuting(null);
        }
    };

    return { mutedUsers, muteError, mutedUsersLoading, unmuting, loadMutedUsers, unmute };
}
