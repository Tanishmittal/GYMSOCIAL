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

            if (storiesRes.data) {
                setStories(storiesRes.data);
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
