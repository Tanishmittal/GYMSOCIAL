import { supabase } from '@/services/client';
import { GymService } from '@/services/gym.service';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

export interface FollowedGymItem {
    id: string;
    name: string;
    location?: string | null;
    image_url?: string | null;
    is_verified?: boolean;
}

export type RelationTab = 'followers' | 'following' | 'following-gyms';

function normalizeRelationTab(type?: string): RelationTab {
    if (type === 'following-gyms') return 'following-gyms';
    if (type === 'following') return 'following';
    return 'followers';
}

export function useUserRelationsPage() {
    const { type = 'followers', username, userId } = useLocalSearchParams<{ type: string; username: string; userId?: string }>();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<RelationTab>(() => normalizeRelationTab(type));
    const [followers, setFollowers] = useState<any[]>([]);
    const [followingPeople, setFollowingPeople] = useState<any[]>([]);
    const [followedGyms, setFollowedGyms] = useState<FollowedGymItem[]>([]);
    const [loading, setLoading] = useState(true);

    useFocusEffect(useCallback(() => {
        let active = true;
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
                    setFollowers([]);
                    setFollowingPeople([]);
                    setFollowedGyms([]);
                    setLoading(false);
                    return;
                }

                const [followersRes, followingRes, gymsRes] = await Promise.all([
                    supabase
                        .from('followers')
                        .select('follower:profiles!follower_id(id, full_name, username, avatar_url)')
                        .eq('following_id', targetId),
                    supabase
                        .from('followers')
                        .select('following:profiles!following_id(id, full_name, username, avatar_url)')
                        .eq('follower_id', targetId),
                    GymService.getFollowedGyms(targetId),
                ]);

                if (!active) return;
                setFollowers(
                    (followersRes.data || []).map((item: any) => ({
                        id: item.follower?.id,
                        name: item.follower?.full_name || item.follower?.username || 'User',
                        avatar: item.follower?.avatar_url || '',
                    })).filter(u => !!u.id)
                );

                setFollowingPeople(
                    (followingRes.data || []).map((item: any) => ({
                        id: item.following?.id,
                        name: item.following?.full_name || item.following?.username || 'User',
                        avatar: item.following?.avatar_url || '',
                    })).filter(u => !!u.id)
                );

                setFollowedGyms((gymsRes.data || []) as FollowedGymItem[]);
            } catch (err) {
                console.error('Error fetching relations:', err);
            } finally {
                if (active) setLoading(false);
            }
        };

        void fetchRelations();
        return () => { active = false; };
    }, [username, userId]));

    const relations = activeTab === 'followers' ? followers : activeTab === 'following' ? followingPeople : [];
    const counts: Record<RelationTab, number> = {
        followers: followers.length,
        following: followingPeople.length,
        'following-gyms': followedGyms.length,
    };

    return {
        type,
        username: username || 'My profile',
        activeTab,
        setActiveTab,
        relations,
        followedGyms,
        counts,
        loading,
        handleBack: () => router.back(),
    };
}
