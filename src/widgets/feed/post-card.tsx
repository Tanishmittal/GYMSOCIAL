import { calculateLikeState } from '@/domains';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import { getAppShareUrl, sharePost } from '@/utils/share';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { CommentSheet } from './comment-sheet';
import { ActionItem, PostActionMenu } from './post-action-menu';

interface PostCardProps {
    post: Post;
    onCommentPosted?: () => void;
    onPostDeleted?: (postId: string) => void;
    style?: StyleProp<ViewStyle>;
}

export function PostCard({ post, onCommentPosted, onPostDeleted, style }: PostCardProps) {
    const isDark = useColorScheme() === 'dark';
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const router = useRouter();
    const { user } = useAuth();
    const currentUserId = user?.id ?? null;
    const [isCommentSheetVisible, setCommentSheetVisible] = useState(false);
    const [isActionMenuVisible, setActionMenuVisible] = useState(false);

    // Optimistic Like State
    const [liked, setLiked] = useState(post.hasLiked || false);
    const [likesCount, setLikesCount] = useState(post.likesCount);

    // Optimistic Save State
    const [saved, setSaved] = useState(post.hasSaved || false);

    // Follow State
    const [isFollowing, setIsFollowing] = useState(false);
    const [isOwnPost, setIsOwnPost] = useState(false);

    // Sync state when post prop updates (e.g. on feed refresh)
    useEffect(() => {
        setLiked(post.hasLiked || false);
        setLikesCount(post.likesCount);
        setSaved(post.hasSaved || false);
    }, [post.id, post.hasLiked, post.likesCount, post.hasSaved]);

    useEffect(() => {
        let isMounted = true;
        // Check if this is the user's own post
        if (currentUserId === post.userId) {
            setIsOwnPost(true);
            return;
        }
        setIsOwnPost(false);
        // Check follow status on mount
        SocialService.isFollowing(post.userId).then((status) => {
            if (isMounted) setIsFollowing(status);
        });
        return () => {
            isMounted = false;
        };
    }, [post.userId, currentUserId]);

    const handleFollow = async () => {
        if (!currentUserId || isOwnPost) return;

        // Optimistic update
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);

        const { error } = await SocialService.toggleFollow(post.userId);
        if (error) {
            // Rollback on error
            setIsFollowing(wasFollowing);
        }
    };

    const handleLike = async () => {
        if (PlatformOS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        // 1. Calculate next state using domain logic
        const nextState = calculateLikeState(likesCount, liked);

        // 2. Optimistic update
        setLiked(nextState.hasLiked);
        setLikesCount(nextState.likesCount);

        // 3. Perform side effect
        const { error } = await SocialService.toggleLike(post.id);
        if (error) {
            // Rollback on error
            setLiked(liked);
            setLikesCount(likesCount);
        }
    };

    const handleSavePost = async () => {
        if (!currentUserId) return;
        if (PlatformOS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        const wasSaved = saved;
        setSaved(!wasSaved);

        const { isSaved, error } = await SocialService.toggleSavePost(post.id);
        if (error) {
            setSaved(wasSaved);
        } else {
            setSaved(isSaved);
        }
    };

    const handleUserPress = useCallback(() => {
        if (isOwnPost) {
            router.push('/(tabs)/profile');
        } else {
            router.push({ pathname: '/user/[id]', params: { id: post.userId } });
        }
    }, [isOwnPost, post.userId, router]);

    const handleGymPress = useCallback(() => {
        if (post.gym) {
            router.push({ pathname: '/gym/[id]', params: { id: post.gym.id } });
        }
    }, [post.gym, router]);

    // Determine display identity (gym or user)
    const displayIdentity = React.useMemo(() => post.gym ? {
        name: post.gym.name,
        avatar: post.gym.logoUrl,
        isGym: true,
        onPress: handleGymPress,
    } : {
        name: post.user?.name || 'User',
        avatar: post.user?.avatar,
        isGym: false,
        onPress: handleUserPress,
    }, [post.gym, post.user?.name, post.user?.avatar, handleGymPress, handleUserPress]);

    const postImageSource = React.useMemo(() => post.imageUrl ? { uri: post.imageUrl } : null, [post.imageUrl]);

    const handleShare = async () => {
        await sharePost(post);
    };

    const handleCopyLink = async () => {
        const postUrl = getAppShareUrl(`/post/${post.id}`);
        await Clipboard.setStringAsync(postUrl);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const confirmDeletePost = () => {
        Alert.alert(
            'Delete Post',
            'Are you sure you want to delete this post? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: handleDeletePost
                }
            ]
        );
    };

    const handleDeletePost = async () => {
        try {
            const { error } = await SocialService.deletePost(post.id);
            if (error) {
                Alert.alert('Error', error.message || 'Failed to delete post. Please try again.');
                return;
            }
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            if (onPostDeleted) {
                onPostDeleted(post.id);
            } else if (onCommentPosted) {
                onCommentPosted(); // Trigger refresh
            }
        } catch (err: any) {
            Alert.alert('Error', err.message || 'An unexpected error occurred while deleting the post.');
        }
    };

    // Build dynamic action menu items
    const buildActions = (): ActionItem[] => {
        const dangerColor = '#F04438';
        const actions: ActionItem[] = [
            { label: 'Share Post', icon: 'share.fill', onPress: handleShare },
            { label: 'Copy Link', icon: 'link', onPress: handleCopyLink },
        ];

        if (!isOwnPost) {
            actions.push({
                label: isFollowing ? 'Unfollow' : 'Follow',
                icon: isFollowing ? 'person.badge.minus' : 'person.badge.plus',
                onPress: handleFollow
            });
            actions.push({
                label: 'Mute User',
                icon: 'speaker.slash.fill',
                onPress: () => Alert.alert('User Muted', `You will see fewer posts from ${post.user?.name || 'this user'}.`)
            });
            actions.push({
                label: 'Report Post',
                icon: 'flag.fill',
                color: dangerColor,
                onPress: () => Alert.alert('Post Reported', 'Thank you for keeping our community safe. Our moderation team will review this post.')
            });
        } else {
            actions.push({
                label: 'Delete Post',
                icon: 'trash.fill',
                color: dangerColor,
                onPress: confirmDeletePost
            });
        }

        return actions;
    };

    const locationText = post.location || post.user?.location;
    const categoryTag = post.gym ? post.gym.name : (post.achievement ? post.achievement : (post.stats && post.stats.length > 0 ? 'Workout' : 'Athlete'));

    return (
        <View style={[styles.cardOuterWrapper, style]}>
            <View style={[styles.islandCard, { backgroundColor: cardBg, borderColor }]}>
                {/* Header */}
                <View style={styles.header}>
                    <UserIdentity
                        user={{
                            id: post.gym ? post.gym.id : post.userId,
                            name: displayIdentity.name,
                            avatar: displayIdentity.avatar,
                            isGym: displayIdentity.isGym,
                            isVerified: !displayIdentity.isGym && (post.user?.isVerified ?? false),
                        }}
                        size={40}
                        subtitle={`${post.timeAgo}${locationText ? ` • ${locationText}` : ''}`}
                        onPress={displayIdentity.onPress}
                        style={{ flex: 1 }}
                        rightAction={
                            <View style={styles.headerActions}>
                                {categoryTag ? (
                                    <View style={[styles.tagPill, { backgroundColor: badgeBg }]}>
                                        <ThemedText style={[styles.tagPillText, { color: textColor }]} numberOfLines={1}>
                                            {post.gym ? `📍 ${categoryTag}` : `⚡ ${categoryTag}`}
                                        </ThemedText>
                                    </View>
                                ) : (!isOwnPost && !isFollowing && !displayIdentity.isGym && (
                                    <TouchableOpacity
                                        onPress={handleFollow}
                                        style={[styles.followPill, { backgroundColor: badgeBg }]}
                                    >
                                        <ThemedText style={[styles.followPillText, { color: primaryColor }]}>
                                            + Follow
                                        </ThemedText>
                                    </TouchableOpacity>
                                ))}
                                <TouchableOpacity
                                    onPress={() => setActionMenuVisible(true)}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    style={styles.moreButton}
                                >
                                    <IconSymbol name="ellipsis" size={18} color={secondaryColor} />
                                </TouchableOpacity>
                            </View>
                        }
                    />
                </View>

                {/* Full Width Media Container with Floating Achievement Badge */}
                {postImageSource && (
                    <View style={styles.mediaContainer}>
                        <Image source={postImageSource} style={styles.image} resizeMode="cover" />
                        {post.achievement && (
                            <View style={styles.floatingAchievementPill}>
                                <ThemedText style={styles.achievementEmoji}>🏆</ThemedText>
                                <ThemedText style={styles.achievementText}>
                                    {post.achievement}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                )}

                {/* Glanceable Workout Stats Bar */}
                {post.stats && post.stats.length > 0 && (
                    <View style={[styles.metricBar, { backgroundColor: badgeBg }]}>
                        {post.stats.map((stat, index) => {
                            const accents = ['#30D158', '#0A84FF', '#FF9F0A', '#FF375F'];
                            const accentBarColor = accents[index % accents.length];
                            return (
                                <View key={index} style={styles.metricItem}>
                                    <View style={styles.metricValueRow}>
                                        <ThemedText style={styles.metricValueText}>{stat.value}</ThemedText>
                                        <ThemedText style={[styles.metricUnitText, { color: secondaryColor }]}>
                                            {' '}{stat.label}
                                        </ThemedText>
                                    </View>
                                    <View style={[styles.metricUnderline, { backgroundColor: accentBarColor }]} />
                                </View>
                            );
                        })}
                    </View>
                )}

                {/* Caption / Content */}
                {post.content?.trim() ? (
                    <View style={styles.captionContainer}>
                        <ThemedText style={styles.captionText}>
                            {post.content}
                        </ThemedText>
                    </View>
                ) : null}

                {/* Grouped Pill Engagement Bar (Instagram-style) */}
                <View style={styles.engagementRow}>
                    {/* Left Combined Pill: Like & Comment Counts */}
                    <View style={[styles.groupedPill, { backgroundColor: badgeBg }]}>
                        <TouchableOpacity
                            style={styles.pillActionBtn}
                            onPress={handleLike}
                            activeOpacity={0.7}
                            accessibilityLabel={liked ? "Unlike" : "Like"}
                            accessibilityRole="button"
                        >
                            <IconSymbol
                                name={liked ? "heart.fill" : "heart"}
                                size={18}
                                color={liked ? "#FF2D55" : secondaryColor}
                            />
                            <ThemedText
                                style={[
                                    styles.pillCountText,
                                    { color: liked ? "#FF2D55" : secondaryColor },
                                    liked && { fontWeight: '800' }
                                ]}
                            >
                                {likesCount}
                            </ThemedText>
                        </TouchableOpacity>

                        <View style={[styles.pillDivider, { backgroundColor: borderColor }]} />

                        <TouchableOpacity
                            style={styles.pillActionBtn}
                            onPress={() => setCommentSheetVisible(true)}
                            activeOpacity={0.7}
                            accessibilityLabel="Comments"
                            accessibilityRole="button"
                        >
                            <IconSymbol name="chatbubble" size={17} color={secondaryColor} />
                            <ThemedText style={[styles.pillCountText, { color: secondaryColor }]}>
                                {post.commentsCount}
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    {/* Circular Action Buttons (Share & Bookmark) */}
                    <View style={styles.iconActionsGroup}>
                        <TouchableOpacity
                            style={[styles.circleActionBtn, { backgroundColor: badgeBg }]}
                            onPress={handleShare}
                            activeOpacity={0.7}
                            accessibilityLabel="Share"
                            accessibilityRole="button"
                        >
                            <IconSymbol name="share.fill" size={15} color={secondaryColor} />
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.circleActionBtn, { backgroundColor: badgeBg }]}
                            onPress={handleSavePost}
                            activeOpacity={0.7}
                            accessibilityLabel={saved ? "Unsave" : "Save"}
                            accessibilityRole="button"
                        >
                            <IconSymbol
                                name={saved ? "bookmark.fill" : "bookmark"}
                                size={15}
                                color={saved ? textColor : secondaryColor}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <CommentSheet
                isVisible={isCommentSheetVisible}
                onClose={() => setCommentSheetVisible(false)}
                postTitle={post.content}
                postId={post.id}
                currentUserId={currentUserId}
                onCommentPosted={onCommentPosted}
            />
            <PostActionMenu
                isVisible={isActionMenuVisible}
                onClose={() => setActionMenuVisible(false)}
                actions={buildActions()}
            />
        </View>
    );
}

const PlatformOS = typeof window !== 'undefined' && !(globalThis as any).nativeCallSyncHook ? 'web' : 'native';

const styles = StyleSheet.create({
    cardOuterWrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 12,
        marginBottom: 16,
    },
    islandCard: {
        borderRadius: 26,
        padding: 14,
        borderWidth: 1,
        elevation: 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    tagPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
        maxWidth: 130,
    },
    tagPillText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    followPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
    },
    followPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    moreButton: {
        padding: 4,
    },
    mediaContainer: {
        width: '100%',
        aspectRatio: 1.05,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#000000',
        marginVertical: 6,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    floatingAchievementPill: {
        position: 'absolute',
        bottom: 12,
        left: 12,
        right: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(18, 18, 22, 0.82)',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        gap: 6,
    },
    achievementEmoji: {
        fontSize: 16,
    },
    achievementText: {
        fontSize: 13,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
    metricBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginTop: 10,
    },
    metricItem: {
        alignItems: 'center',
    },
    metricValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    metricValueText: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    metricUnitText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    metricUnderline: {
        height: 2.5,
        width: '100%',
        borderRadius: 2,
        marginTop: 4,
    },
    captionContainer: {
        marginTop: 10,
        paddingHorizontal: 2,
    },
    captionText: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '400',
    },
    engagementRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
    },
    groupedPill: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    pillActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 4,
    },
    flexEmoji: {
        fontSize: 15,
    },
    pillCountText: {
        fontSize: 13,
        fontWeight: '600',
    },
    pillDivider: {
        width: 1,
        height: 14,
        marginHorizontal: 6,
    },
    quickCommentPill: {
        flex: 1,
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        justifyContent: 'center',
    },
    quickCommentText: {
        fontSize: 12,
        fontWeight: '500',
    },
    iconActionsGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    circleActionBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
