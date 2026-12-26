import { SocialService } from '@/services/social.service';
import { Post, Story } from '@/types';
import { useNavigation as useAppNavigation } from '@/ui-state/navigation-context';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';

const PAGE_SIZE = 20;

export function useHomePage() {
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;
    const { setHideHeader } = useAppNavigation();
    const [posts, setPosts] = useState<Post[]>([]);
    const [stories, setStories] = useState<Story[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const requestId = useRef(0);
    const nextPage = useRef(1);
    const canLoadMore = useRef(false);
    const loadingMoreRef = useRef(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState(false);

    // Ensure header is visible on Home screen whenever focused
    useFocusEffect(
        useCallback(() => {
            setHideHeader(false);
        }, [setHideHeader])
    );

    const loadFeed = useCallback(async () => {
        const id = ++requestId.current;
        canLoadMore.current = false;
        loadingMoreRef.current = false;
        setLoadingMore(false);
        setLoadMoreError(false);
        try {
            setError(null);

            const [feedRes, storiesRes] = await Promise.all([
                SocialService.getFeed(PAGE_SIZE, 0, 'home'),
                SocialService.getStories()
            ]);

            if (id !== requestId.current) return;

            if (feedRes.error) {
                setError(feedRes.error.message || 'Failed to load feed');
            } else {
                setPosts(feedRes.data || []);
                nextPage.current = 1;
                canLoadMore.current = Boolean(feedRes.hasMore);
            }

            if (storiesRes.error) {
                console.error('Story fetch error reported to hook:', storiesRes.error);
            } else {
                setStories(storiesRes.data || []);
            }
        } catch {
            if (id === requestId.current) setError('Failed to load feed');
        } finally {
            if (id === requestId.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    const loadMore = useCallback(async () => {
        if (!canLoadMore.current || loadingMoreRef.current) return;
        const id = requestId.current;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        setLoadMoreError(false);
        try {
            const response = await SocialService.getFeed(PAGE_SIZE, nextPage.current, 'home');
            if (id !== requestId.current) return;
            if (response.error) throw response.error;
            nextPage.current += 1;
            canLoadMore.current = Boolean(response.hasMore);
            setPosts(previous => {
                const existingIds = new Set(previous.map(post => post.id));
                return [...previous, ...(response.data ?? []).filter(post => !existingIds.has(post.id))];
            });
        } catch {
            if (id === requestId.current) setLoadMoreError(true);
        } finally {
            if (id === requestId.current) {
                loadingMoreRef.current = false;
                setLoadingMore(false);
            }
        }
    }, []);

    useFocusEffect(useCallback(() => {
        void loadFeed();
    }, [loadFeed]));

    const handleRefresh = () => {
        setRefreshing(true);
        void loadFeed();
    };

    const handleCommentPosted = useCallback(() => {
        // Refresh feed after comment is posted
        void loadFeed();
    }, [loadFeed]);

    const handlePostDeleted = useCallback((deletedPostId: string) => {
        setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
        void loadFeed();
    }, [loadFeed]);

    const handleUserMuted = useCallback((userId: string) => {
        setPosts(previous => previous.filter(post => post.userId !== userId));
        setStories(previous => previous.filter(story => story.userId !== userId));
        void loadFeed();
    }, [loadFeed]);

    return {
        posts,
        stories,
        loading,
        refreshing,
        loadingMore,
        loadMoreError,
        loadMore,
        error,
        isLargeScreen,
        handleRefresh,
        handleCommentPosted,
        handlePostDeleted,
        handleUserMuted,
        loadFeed
    };
}
