import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { PostCard } from '@/widgets/feed/post-card';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

export default function PostFeedScreen() {
    const { userId, gymId, isSaved, initialPostId } = useLocalSearchParams<{ userId?: string; gymId?: string; isSaved?: string; initialPostId?: string }>();
    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const flatListRef = useRef<FlatList>(null);
    const accentColor = useThemeColor({}, 'accent');
    const backgroundColor = useThemeColor({}, 'background');

    const loadPosts = useCallback(async () => {
        setLoading(true);
        let response;
        if (isSaved === 'true') {
            response = await SocialService.getSavedPosts(userId);
        } else if (userId) {
            response = await SocialService.getUserPosts(userId, 50);
        } else if (gymId) {
            response = await SocialService.getGymPosts(gymId, 50);
        }

        if (response?.data) {
            setPosts(response.data);

            // Scroll to initial post if provided
            if (initialPostId) {
                const index = response.data.findIndex((p: any) => p.id === initialPostId);
                if (index !== -1) {
                    setTimeout(() => {
                        flatListRef.current?.scrollToIndex({ index, animated: false });
                    }, 100);
                }
            }
        }
        setLoading(false);
    }, [isSaved, userId, gymId, initialPostId]);

    useEffect(() => {
        const pendingLoad = setTimeout(() => {
            void loadPosts();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [loadPosts]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadPosts();
        setRefreshing(false);
    };

    const handlePostDeleted = (deletedPostId: string) => {
        setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
    };

    if (loading && posts.length === 0) {
        return (
            <View style={[styles.container, { backgroundColor }, styles.centered]}>
                <ActivityIndicator size="large" color={accentColor} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <ScreenHeader title="Posts" leftAction="back" />

            <FlatList
                ref={flatListRef}
                data={posts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <PostCard
                        post={item}
                        onCommentPosted={loadPosts}
                        onPostDeleted={handlePostDeleted}
                    />
                )}
                onRefresh={handleRefresh}
                refreshing={refreshing}
                contentContainerStyle={styles.listContent}
                getItemLayout={(data, index) => ({
                    length: 600, // Estimated height of PostCard
                    offset: 600 * index,
                    index,
                })}
                onScrollToIndexFailed={(info) => {
                    setTimeout(() => {
                        flatListRef.current?.scrollToIndex({ index: info.index, animated: false });
                    }, 100);
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        paddingBottom: 40,
    },
});
