import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { PostDetailModal } from '@/widgets/feed/post-detail-modal';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

interface PostGridProps {
    userId?: string;
    gymId?: string;
}

export function PostGrid({ userId, gymId }: PostGridProps) {
    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const surfaceColor = useThemeColor({}, 'card');
    const router = useRouter();
    const { width } = useWindowDimensions();
    const columnWidth = (width) / 3;

    const [activeTab, setActiveTab] = useState('posts');

    const loadPosts = useCallback(async () => {
        let response;
        if (activeTab === 'saved') {
            response = await SocialService.getSavedPosts(userId);
        } else if (userId) {
            response = await SocialService.getUserPosts(userId);
        } else if (gymId) {
            response = await SocialService.getGymPosts(gymId);
        }

        if (response?.data) {
            const data = response.data;
            if (activeTab === 'reels') {
                setPosts(data.filter((p: any) => p.mediaType === 'video' || p.videoUrl));
            } else {
                setPosts(data);
            }
        } else {
            setPosts([]);
        }
        setLoading(false);
    }, [userId, gymId, activeTab]);

    useFocusEffect(
        useCallback(() => {
            loadPosts();
        }, [loadPosts])
    );

    const handlePostDeleted = useCallback((deletedPostId: string) => {
        setPosts((prev) => prev.filter((p) => p.id !== deletedPostId));
    }, []);

    const allTabs: { id: string; icon: IconSymbolName }[] = [
        { id: 'posts', icon: 'square.grid.3x3.fill' },
        { id: 'reels', icon: 'play.circle.fill' },
        { id: 'saved', icon: 'bookmark.fill' },
    ];
    const tabs = gymId ? allTabs.filter(t => t.id !== 'saved') : allTabs;

    const handlePress = (index: number) => {
        const post = posts[index];
        if (!post) return;

        if (activeTab === 'posts' || activeTab === 'saved') {
            router.push({
                pathname: '/social/post-feed',
                params: {
                    userId,
                    gymId,
                    isSaved: activeTab === 'saved' ? 'true' : undefined,
                    initialPostId: post.id
                }
            });
        } else {
            setSelectedIndex(index);
            setViewerVisible(true);
        }
    };

    const renderGrid = () => (
        <View style={styles.grid}>
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={accentColor} />
                </View>
            ) : posts.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <IconSymbol name="square.stack.3d.up.slash" size={32} color={secondaryColor} />
                    <ThemedText style={{ opacity: 0.6, marginTop: 12 }}>No posts yet</ThemedText>
                </View>
            ) : (
                posts.map((post, index) => {
                    if (!post) return null;
                    return (
                        <Pressable
                            key={post.id || `post-${index}`}
                            style={[styles.gridItem, { width: columnWidth, height: columnWidth }]}
                            onPress={() => handlePress(index)}
                        >
                            {post.imageUrl ? (
                                <Image source={{ uri: post.imageUrl }} style={styles.image} />
                            ) : (
                                <View style={[styles.textPlaceholder, { backgroundColor: surfaceColor }]}>
                                    <ThemedText numberOfLines={4} style={styles.contentText}>
                                        {post.content}
                                    </ThemedText>
                                </View>
                            )}
                            {post.imageUrl && (
                                <View style={styles.multiIcon}>
                                    <IconSymbol name="square.fill.on.square.fill" size={14} color="#fff" />
                                </View>
                            )}
                        </Pressable>
                    );
                })
            )}
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={[styles.tabBar, { borderTopColor: border }]}>
                {tabs.map((tab) => (
                    <Pressable
                        key={tab.id}
                        style={[
                            styles.tabItem,
                            activeTab === tab.id && { borderBottomColor: accentColor, borderBottomWidth: 2 }
                        ]}
                        onPress={() => setActiveTab(tab.id)}
                    >
                        <ReviewIndicator
                            active={activeTab === tab.id}
                            tab={tab}
                            accent={accentColor}
                            secondary={secondaryColor}
                        />
                    </Pressable>
                ))}
            </View>

            {renderGrid()}

            <PostDetailModal
                visible={viewerVisible}
                onClose={() => setViewerVisible(false)}
                posts={posts}
                initialIndex={selectedIndex}
                onPostDeleted={handlePostDeleted}
            />
        </View>
    );
}

function ReviewIndicator({ active, tab, accent, secondary }: any) {
    return (
        <IconSymbol
            name={tab.icon}
            size={20}
            color={active ? accent : secondary}
        />
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        borderTopWidth: 1,
        marginBottom: 2,
    },
    tabItem: {
        flex: 1,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    gridItem: {
        padding: 1,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    textPlaceholder: {
        width: '100%',
        height: '100%',
        padding: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contentText: {
        fontSize: 10,
        textAlign: 'center',
        opacity: 0.8,
    },
    multiIcon: {
        position: 'absolute',
        top: 8,
        right: 8,
    },
    loadingContainer: {
        width: '100%',
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        width: '100%',
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
