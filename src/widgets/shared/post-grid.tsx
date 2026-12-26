import { MediaImage } from '@/elements/media-image';
import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { PostDetailModal } from '@/widgets/feed/post-detail-modal';
import { PersonalRecords } from '@/widgets/profile/personal-records';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface PostGridProps {
    userId?: string;
    gymId?: string;
    showPRsTab?: boolean;
    showTabs?: boolean;
    isOwner?: boolean;
}

export function PostGrid({ userId, gymId, showPRsTab = false, showTabs = true, isOwner = true }: PostGridProps) {
    const isDark = useColorScheme() === 'dark';
    const [posts, setPosts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const surfaceColor = useThemeColor({}, 'card');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const router = useRouter();
    const { width } = useWindowDimensions();

    const [activeTab, setActiveTab] = useState<'posts' | 'reels' | 'saved' | 'prs'>('posts');

    const contentWidth = Math.min(width, 600);
    const gap = 5;
    const padding = 16;
    const columnWidth = Math.floor((contentWidth - padding * 2 - gap * 2) / 3);

    const loadPosts = useCallback(async () => {
        if (activeTab === 'prs') return;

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

    const allTabs: { id: 'posts' | 'reels' | 'saved' | 'prs'; label: string; icon: IconSymbolName }[] = [
        { id: 'posts', label: 'Posts', icon: 'square.grid.3x3.fill' },
        { id: 'reels', label: 'Reels', icon: 'play.circle.fill' },
        { id: 'saved', label: 'Saved', icon: 'bookmark.fill' },
        { id: 'prs', label: 'PRs', icon: 'trophy.fill' },
    ];
    const tabs = allTabs.filter((t) => {
        if (t.id === 'saved') return !gymId && isOwner;
        if (t.id === 'prs') return isOwner && showPRsTab && Boolean(userId);
        return true;
    });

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
                    initialPostId: post.id,
                },
            });
        } else {
            setSelectedIndex(index);
            setViewerVisible(true);
        }
    };

    const renderGrid = () => (
        <View style={[styles.gridContainer, { maxWidth: 600, width: '100%', alignSelf: 'center', paddingHorizontal: padding }]}>
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={accentColor} />
                </View>
            ) : posts.length === 0 ? (
                <View style={[styles.emptyContainer, { borderColor: border, backgroundColor: isDark ? '#161618' : '#FAFAFA' }]}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: badgeBg }]}>
                        <IconSymbol name="square.stack.3d.up.slash" size={26} color={secondaryColor} />
                    </View>
                    <ThemedText style={[styles.emptyTitle, { color: textColor }]}>
                        {activeTab === 'saved' ? 'No Saved Posts' : activeTab === 'reels' ? 'No Reels Yet' : 'No Posts Yet'}
                    </ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>
                        {activeTab === 'saved'
                            ? 'Posts you bookmark will appear here.'
                            : 'Workouts, photos, and updates will be shared on this grid.'}
                    </ThemedText>
                </View>
            ) : (
                <View style={styles.grid}>
                    {posts.map((post, index) => {
                        if (!post) return null;
                        const isVideo = post.mediaType === 'video' || post.videoUrl;
                        return (
                            <Pressable
                                key={post.id || `post-${index}`}
                                style={[
                                    styles.gridItem,
                                    {
                                        width: columnWidth,
                                        height: columnWidth,
                                        borderColor: border,
                                        backgroundColor: isDark ? '#161618' : '#F7F7F8',
                                    },
                                ]}
                                onPress={() => handlePress(index)}
                            >
                                {post.imageUrl ? (
                                    <MediaImage thumbnail source={{ uri: post.imageUrl }} style={styles.image} resizeMode="cover" />
                                ) : (
                                    <View style={[styles.textPlaceholder, { backgroundColor: surfaceColor }]}>
                                        <ThemedText numberOfLines={4} style={[styles.contentText, { color: textColor }]}>
                                            {post.content}
                                        </ThemedText>
                                    </View>
                                )}

                                {/* Video or Multi Indicator */}
                                {isVideo ? (
                                    <View style={styles.badgeIndicator}>
                                        <IconSymbol name="play.fill" size={11} color="#FFFFFF" />
                                    </View>
                                ) : post.imageUrl ? (
                                    <View style={styles.badgeIndicator}>
                                        <IconSymbol name="square.fill.on.square.fill" size={11} color="#FFFFFF" />
                                    </View>
                                ) : null}
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Segmented Capsule Tab Bar */}
            {showTabs && (
            <View style={styles.tabBarWrapper}>
                <View
                    style={[
                        styles.capsuleTabBar,
                        {
                            backgroundColor: isDark ? '#18181B' : '#F2F2F4',
                            borderColor: border,
                        },
                    ]}
                >
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <TouchableOpacity
                                key={tab.id}
                                style={[
                                    styles.tabItem,
                                    isActive && [
                                        styles.tabItemActive,
                                        {
                                            backgroundColor: isDark ? '#27272A' : '#FFFFFF',
                                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                        },
                                    ],
                                ]}
                                onPress={() => setActiveTab(tab.id)}
                                activeOpacity={0.8}
                            >
                                <IconSymbol
                                    name={tab.icon}
                                    size={17}
                                    color={isActive ? textColor : secondaryColor}
                                />
                                <ThemedText
                                    style={[
                                        styles.tabLabel,
                                        {
                                            color: isActive ? textColor : secondaryColor,
                                            fontWeight: isActive ? '700' : '500',
                                        },
                                    ]}
                                >
                                    {tab.label}
                                </ThemedText>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>
            )}

            {activeTab === 'prs' ? (
                <PersonalRecords userId={userId} isOwner={isOwner} />
            ) : (
                renderGrid()
            )}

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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginBottom: 20,
    },
    tabBarWrapper: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        marginBottom: 12,
    },
    capsuleTabBar: {
        flexDirection: 'row',
        borderRadius: 22,
        padding: 4,
        borderWidth: 1,
    },
    tabItem: {
        flex: 1,
        minHeight: 40,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    tabItemActive: {
        borderWidth: 1,
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    tabLabel: {
        fontSize: 12,
        letterSpacing: 0.2,
    },
    gridContainer: {
        width: '100%',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 5,
    },
    gridItem: {
        borderRadius: 14,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    textPlaceholder: {
        width: '100%',
        height: '100%',
        padding: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    contentText: {
        fontSize: 11,
        lineHeight: 15,
        textAlign: 'center',
        fontWeight: '500',
    },
    badgeIndicator: {
        position: 'absolute',
        top: 6,
        right: 6,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        width: 22,
        height: 22,
        borderRadius: 11,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    loadingContainer: {
        width: '100%',
        height: 180,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        width: '100%',
        borderRadius: 22,
        borderWidth: 1,
        borderStyle: 'dashed',
        paddingVertical: 32,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    emptyIconCircle: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    emptyTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    emptySubtitle: {
        fontSize: 12,
        textAlign: 'center',
        lineHeight: 17,
        maxWidth: 240,
    },
});

