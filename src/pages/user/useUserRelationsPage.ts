import { supabase } from '@/services/client';
import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export interface FollowedGymItem {
    id: string;
    name: string;
    location?: string | null;
    image_url?: string | null;
    is_verified?: boolean;
}

export function useUserRelationsPage() {
    const { type = 'followers', username = 'User', userId } = useLocalSearchParams<{ type: string; username: string; userId?: string }>();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState(type);
    const [relations, setRelations] = useState<any[]>([]);
    const [followedGyms, setFollowedGyms] = useState<FollowedGymItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRelations = async () => {
            setLoading(true);
            try {
                let targetId = userId;
                if (!targetId && username) {
                    const cleanUsername = username.replace(/^@/, '');
                    const { data: p } = await supabase
                        .from('profiles')
                        .select('id')
                        .ilike('username', cleanUsername)
                        .maybeSingle();
                    targetId = p?.id;
                }

                if (!targetId) {
                    const { data: { user: authUser } } = await supabase.auth.getUser();
                    targetId = authUser?.id;
                }

                if (!targetId) {
                    setRelations([]);
                    setFollowedGyms([]);
                    setLoading(false);
                    return;
                }

                if (activeTab === 'followers') {
                    setFollowedGyms([]);
                    const { data } = await supabase
                        .from('followers')
                        .select('follower:profiles!follower_id(id, full_name, username, avatar_url)')
                        .eq('following_id', targetId);

                    const formatted = (data || []).map((item: any) => ({
                        id: item.follower?.id,
                        name: item.follower?.full_name || item.follower?.username || 'User',
                        avatar: item.follower?.avatar_url || '',
                    })).filter(u => !!u.id);

                    setRelations(formatted);
                } else {
                    const [peopleRes, gymsRes] = await Promise.all([
                        supabase
                            .from('followers')
                            .select('following:profiles!following_id(id, full_name, username, avatar_url)')
                            .eq('follower_id', targetId),
                        GymService.getFollowedGyms(targetId),
                    ]);

                    const formatted = (peopleRes.data || []).map((item: any) => ({
                        id: item.following?.id,
                        name: item.following?.full_name || item.following?.username || 'User',
                        avatar: item.following?.avatar_url || '',
                    })).filter(u => !!u.id);

                    setRelations(formatted);
                    setFollowedGyms((gymsRes.data || []) as FollowedGymItem[]);
                }
            } catch (err) {
                console.error('Error fetching relations:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchRelations();
    }, [activeTab, username, userId]);

    return {
        type,
        username,
        activeTab,
        setActiveTab,
        relations,
        followedGyms,
        loading,
        handleBack: () => router.back(),
    };
}
