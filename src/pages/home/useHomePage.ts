import { SocialService } from '@/services/social.service';
import { Post, Story } from '@/types';
import { useNavigation as useAppNavigation } from '@/ui-state/navigation-context';
import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

export function useHomePage() {
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;
    const navigation = useNavigation();
    const { setHideHeader } = useAppNavigation();
    const [posts, setPosts] = useState<Post[]>([]);
    const [stories, setStories] = useState<Story[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Ensure header is visible on Home screen whenever focused
    useFocusEffect(
        useCallback(() => {
            setHideHeader(false);
        }, [setHideHeader])
    );

    const loadFeed = useCallback(async (isRefresh = false) => {
        try {
            if (!isRefresh) setLoading(true);
            setError(null);

            const [feedRes, storiesRes] = await Promise.all([
                SocialService.getFeed(20, 0),
                SocialService.getStories()
            ]);

            if (feedRes.error) {
                setError(feedRes.error.message || 'Failed to load feed');
                if (!isRefresh) setPosts([]);
            } else {
                setPosts(feedRes.data || []);
            }

            if (storiesRes.error) {
                console.error('Story fetch error reported to hook:', storiesRes.error);
                // We don't block the whole feed if stories fail, but we'll log it
            }

            const loadedStories = storiesRes.data || [];
            if (loadedStories.length < 4) {
                const demoStories: Story[] = [
                    {
                        id: 'demo-1',
                        userId: 'demo-user-1',
                        user: {
                            id: 'demo-user-1',
                            name: 'Jenny Wilson',
                            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                            username: 'jennywilson',
                        },
                        imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600',
                        timeAgo: '1h ago',
                        isSeen: false,
                    },
                    {
                        id: 'demo-2',
                        userId: 'demo-user-2',
                        user: {
                            id: 'demo-user-2',
                            name: 'Alex Lift',
                            avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
                            username: 'alexlift',
                        },
                        imageUrl: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=600',
                        timeAgo: '3h ago',
                        isSeen: false,
                    },
                    {
                        id: 'demo-3',
                        userId: 'demo-user-3',
                        user: {
                            id: 'demo-user-3',
                            name: 'Marcus PR',
                            avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
                            username: 'marcuspr',
                        },
                        imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=600',
                        timeAgo: '5h ago',
                        isSeen: false,
                    },
                ];
                // Keep unique stories
                const existingIds = new Set(loadedStories.map((s) => s.id));
                const merged = [...loadedStories, ...demoStories.filter((d) => !existingIds.has(d.id))];
                setStories(merged);
            } else {
                setStories(loadedStories);
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred');
            if (!isRefresh) setPosts([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadFeed();
    }, [loadFeed]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadFeed(true);
    };

    const handleCommentPosted = useCallback(() => {
        // Refresh feed after comment is posted
        loadFeed(true);
    }, [loadFeed]);

    const handlePostDeleted = useCallback((deletedPostId: string) => {
        setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
    }, []);

    return {
        posts,
        stories,
        loading,
        refreshing,
        error,
        isLargeScreen,
        handleRefresh,
        handleCommentPosted,
        handlePostDeleted,
        loadFeed
    };
}
