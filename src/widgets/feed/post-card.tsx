import { MediaImage } from '@/elements/media-image';
import { calculateLikeState } from '@/domains';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { usePostEngagement } from '@/hooks/use-post-engagement';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import { getAppShareUrl, sharePost } from '@/utils/share';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CommentSheet } from './comment-sheet';
import { ActionItem, PostActionMenu } from './post-action-menu';

const followListeners = new Set<(targetUserId: string, following: boolean) => void>();

interface PostCardProps {
    initialCommentId?: string;
    post: Post;
    onCommentPosted?: () => void;
    onPostDeleted?: (postId: string) => void;
    onUserMuted?: (userId: string) => void;
    style?: StyleProp<ViewStyle>;
    variant?: 'feed' | 'detail';
}

export function PostCard({ post, initialCommentId, onCommentPosted, onPostDeleted, onUserMuted, style, variant = 'feed' }: PostCardProps) {
    const isDetail = variant === 'detail';
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const router = useRouter();
    const { user } = useAuth();
    const currentUserId = user?.id ?? null;
    const engagement = usePostEngagement(post.id, Boolean(currentUserId));
    const [isCommentSheetVisible, setCommentSheetVisible] = useState(Boolean(initialCommentId));
    const [isActionMenuVisible, setActionMenuVisible] = useState(false);
    const [failedImageUri, setFailedImageUri] = useState<string | null>(null);
    const [imageDimensions, setImageDimensions] = useState<{ uri: string; aspectRatio: number } | null>(null);
    const [viewerUri, setViewerUri] = useState<string | null>(null);
    const [moderationMessage, setModerationMessage] = useState('');
    const [moderating, setModerating] = useState(false);
    const reportKey = currentUserId ? `${currentUserId}:${post.id}` : null;
    const [reportStatus, setReportStatus] = useState<{ key: string; state: 'reported' | 'available' | 'error' } | null>(null);
    const reportState = reportStatus?.key === reportKey ? reportStatus?.state : undefined;

    useEffect(() => {
        if (!isActionMenuVisible || !currentUserId || !reportKey || moderating) return;
        let active = true;
        SocialService.getPostReportStatus(post.id, currentUserId).then(({ reported, error }) => {
            if (active) setReportStatus({ key: reportKey, state: error ? 'error' : reported ? 'reported' : 'available' });
        }).catch(() => {
            if (active) setReportStatus({ key: reportKey, state: 'error' });
        });
        return () => { active = false; };
    }, [currentUserId, isActionMenuVisible, moderating, post.id, reportKey]);

    // Optimistic Like State
    const [liked, setLiked] = useState(post.hasLiked || false);
    const [likesCount, setLikesCount] = useState(post.likesCount);
    const [optimisticEngagement, setOptimisticEngagement] = useState<typeof engagement | undefined>(undefined);
    const displayedLikes = optimisticEngagement === engagement ? likesCount : engagement?.likes ?? likesCount;

    // Optimistic Save State
    const [saved, setSaved] = useState(post.hasSaved || false);

    // Caption expand/collapse state (minimized to 2 lines in feed, expanded in detail view)
    const [captionExpanded, setCaptionExpanded] = useState(Boolean(isDetail));
    const [captionTruncated, setCaptionTruncated] = useState(false);

    // Follow State
    const [isFollowing, setIsFollowing] = useState(false);
    const isOwnPost = currentUserId === post.userId;

    // Sync state when post prop updates (e.g. on feed refresh)
    const [previousPost, setPreviousPost] = useState(post);
    if (previousPost.id !== post.id || previousPost.hasLiked !== post.hasLiked ||
        previousPost.likesCount !== post.likesCount || previousPost.hasSaved !== post.hasSaved) {
        const postChanged = previousPost.id !== post.id;
        setPreviousPost(post);
        setLiked(post.hasLiked || false);
        setLikesCount(post.likesCount);
        setSaved(post.hasSaved || false);
        if (postChanged) {
            setCaptionExpanded(Boolean(isDetail));
            setCaptionTruncated(false);
        }
    }

    const imageFailed = Boolean(post.imageUrl && failedImageUri === post.imageUrl);

    const followTargetKey = post.gym ? `gym:${post.gym.id}` : `user:${post.userId}`;

    const syncFollowStatus = useCallback(() => {
        if (!currentUserId || currentUserId === post.userId) {
            return () => {};
        }
        let isMounted = true;
        const checkFollow = post.gym
            ? GymService.isFollowingGym(post.gym.id).then(({ isFollowing: status }) => status)
            : SocialService.isFollowing(post.userId);

        checkFollow.then((status) => {
            if (isMounted) setIsFollowing(status);
        }).catch(() => {});
        return () => {
            isMounted = false;
        };
    }, [post.gym, post.userId, currentUserId]);

    useEffect(() => syncFollowStatus(), [syncFollowStatus]);

    useFocusEffect(
        useCallback(() => syncFollowStatus(), [syncFollowStatus])
    );

    useEffect(() => {
        const listener = (targetKey: string, following: boolean) => {
            if (targetKey === followTargetKey) {
                setIsFollowing(following);
            }
        };
        followListeners.add(listener);
        return () => {
            followListeners.delete(listener);
        };
    }, [followTargetKey]);

    const handleFollow = async () => {
        if (!currentUserId || isOwnPost) return;

        // Optimistic update across all mounted cards for this author or gym
        const nextFollowing = !isFollowing;
        setIsFollowing(nextFollowing);
        followListeners.forEach((listener) => listener(followTargetKey, nextFollowing));

        const { error } = post.gym
            ? await (isFollowing ? GymService.unfollowGym(post.gym.id) : GymService.followGym(post.gym.id))
            : await SocialService.toggleFollow(post.userId);
        if (error) {
            // Rollback on error
            setIsFollowing(!nextFollowing);
            followListeners.forEach((listener) => listener(followTargetKey, !nextFollowing));
        }
    };

    const handleLike = async () => {
        if (PlatformOS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        // 1. Calculate next state using domain logic
        const nextState = calculateLikeState(displayedLikes, liked);

        // 2. Optimistic update
        setLiked(nextState.hasLiked);
        setOptimisticEngagement(engagement);
        setLikesCount(nextState.likesCount);

        // 3. Perform side effect
        const { error } = await SocialService.toggleLike(post.id);
        if (error) {
            // Rollback on error
            setLiked(liked);
            setLikesCount(displayedLikes);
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
    const mediaAspectRatio = imageDimensions?.uri === postImageSource?.uri
        ? imageDimensions?.aspectRatio ?? 1
        : 1;

    const handleShare = async () => {
        await sharePost(post);
    };

    const handleCopyLink = async () => {
        const postUrl = getAppShareUrl(`/post/${post.id}`);
        await Clipboard.setStringAsync(postUrl);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    };

    const handleModerationAction = async (action: 'report' | 'mute') => {
        if (!currentUserId || moderating || (action === 'report' && reportState !== 'available')) return;
        setModerating(true);
        setModerationMessage('');
        try {
            const { error } = action === 'report'
                ? await SocialService.reportPost(post.id)
                : await SocialService.muteUser(post.userId);
            if (error) throw error;
            if (action === 'mute') onUserMuted?.(post.userId);
            else {
                if (reportKey) setReportStatus({ key: reportKey, state: 'reported' });
                setModerationMessage('Report submitted.');
            }
        } catch {
            setModerationMessage(action === 'report'
                ? 'Could not submit the report. Please try again.'
                : 'Could not mute this user. Please try again.');
        } finally {
            setModerating(false);
        }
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
            if (currentUserId && onUserMuted && !post.gym) actions.push({
                label: 'Mute User',
                icon: 'speaker.slash.fill',
                onPress: () => { void handleModerationAction('mute'); }
            });
            if (currentUserId) actions.push({
                label: reportState === 'reported' ? 'Reported'
                    : reportState === 'error' ? 'Report status unavailable'
                    : !reportState ? 'Checking report status…' : 'Report Post',
                disabled: reportState !== 'available' || moderating,
                confirmation: 'Your report will be sent for review.',
                icon: 'flag.fill',
                color: dangerColor,
                onPress: () => { void handleModerationAction('report'); }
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

    const locationText = post.location?.trim();
    const categoryTag = post.gym ? null : post.achievement || (post.stats?.length ? 'Workout' : null);

    return (
        <View style={[styles.cardOuterWrapper, isDetail && styles.detailWrapper, style]}>
            <View style={[styles.islandCard, { backgroundColor: cardBg, borderColor }, isDetail && styles.detailCard]}>
                {moderationMessage ? (
                    <ThemedText accessibilityLiveRegion="polite" style={{ padding: 12 }}>{moderationMessage}</ThemedText>
                ) : null}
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
                                            {`⚡ ${categoryTag}`}
                                        </ThemedText>
                                    </View>
                                ) : (!isOwnPost && !isFollowing && (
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
                                    onPress={() => {
                                        if (reportState !== 'reported') setReportStatus(null);
                                        setActionMenuVisible(true);
                                    }}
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
                    <View style={[
                        styles.mediaContainer,
                        isDetail && styles.detailMedia,
                        { backgroundColor: isDetail ? badgeBg : cardBg, aspectRatio: imageFailed ? 1 : mediaAspectRatio },
                    ]}>
                        {imageFailed ? (
                            <Pressable style={styles.imageError} accessibilityRole="button" onPress={() => setFailedImageUri(null)}>
                                <IconSymbol name="photo.fill" size={32} color={secondaryColor} />
                                <ThemedText style={{ color: secondaryColor }}>Photo unavailable. Tap to retry</ThemedText>
                            </Pressable>
                        ) : (
                            <Pressable
                                style={styles.image}
                                accessibilityRole="button"
                                accessibilityLabel="View photo full screen"
                                onPress={() => setViewerUri(postImageSource.uri)}
                            >
                                <MediaImage
                                    source={postImageSource}
                                    style={styles.image}
                                    resizeMode="contain"
                                    onLoad={({ source }) => {
                                        const ratio = source ? source.width / source.height : 0;
                                        if (Number.isFinite(ratio) && ratio > 0) {
                                            setImageDimensions({ uri: postImageSource.uri, aspectRatio: ratio });
                                        }
                                    }}
                                    onError={() => setFailedImageUri(post.imageUrl || null)}
                                />
                            </Pressable>
                        )}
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
                {post.content?.trim() ? (() => {
                    const trimmedCaption = post.content.trim();
                    const canToggleCaption = !isDetail && (
                        captionTruncated
                        || trimmedCaption.length > 100
                        || trimmedCaption.split('\n').length > 2
                    );
                    const isExpanded = Boolean(isDetail) || captionExpanded;
                    return (
                        <Pressable
                            style={styles.captionContainer}
                            disabled={!canToggleCaption}
                            onPress={() => setCaptionExpanded((prev) => !prev)}
                            accessibilityRole={canToggleCaption ? 'button' : undefined}
                            accessibilityLabel={canToggleCaption ? (isExpanded ? 'Show less caption' : 'Show full caption') : undefined}
                            hitSlop={canToggleCaption ? { top: 6, bottom: 6, left: 4, right: 4 } : undefined}
                        >
                            <ThemedText
                                style={styles.captionText}
                                numberOfLines={isExpanded ? undefined : 2}
                                onTextLayout={(e) => {
                                    if (!isExpanded && e.nativeEvent.lines.length > 2 && !captionTruncated) {
                                        setCaptionTruncated(true);
                                    }
                                }}
                            >
                                {post.content}
                            </ThemedText>
                            {canToggleCaption && (
                                <ThemedText style={[styles.captionToggleText, { color: secondaryColor }]}>
                                    {isExpanded ? 'See less' : 'See more'}
                                </ThemedText>
                            )}
                        </Pressable>
                    );
                })() : null}

                {!!post.taggedPeople?.length && (
                    <View style={styles.taggedPeople}>
                        <ThemedText style={{ color: secondaryColor }}>With</ThemedText>
                        {post.taggedPeople.map(person => (
                            <Pressable key={person.id} accessibilityRole="link" accessibilityLabel={`Open profile for ${person.name}`}
                                onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}>
                                <ThemedText type="link">{person.name}</ThemedText>
                            </Pressable>
                        ))}
                    </View>
                )}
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
                                {displayedLikes}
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
                                {engagement?.comments ?? post.commentsCount}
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

            {viewerUri && (
                <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={() => setViewerUri(null)}>
                    <SafeAreaView style={styles.photoViewer} accessibilityViewIsModal>
                        <Pressable
                            style={styles.viewerClose}
                            accessibilityRole="button"
                            accessibilityLabel="Close full-screen photo"
                            onPress={() => setViewerUri(null)}
                        >
                            <IconSymbol name="xmark" size={24} color="#fff" />
                        </Pressable>
                        <MediaImage source={{ uri: viewerUri }} style={styles.viewerPhoto} resizeMode="contain" accessibilityLabel="Post photo" />
                    </SafeAreaView>
                </Modal>
            )}
            <CommentSheet
                initialCommentId={initialCommentId}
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
    detailWrapper: {
        width: '100%',
        maxWidth: 640,
        paddingHorizontal: 0,
        marginBottom: 0,
    },
    detailCard: {
        borderRadius: 20,
        padding: 16,
    },
    detailMedia: {
        borderRadius: 12,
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
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        marginVertical: 6,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    photoViewer: {
        flex: 1,
        backgroundColor: '#080808',
    },
    viewerClose: {
        alignSelf: 'flex-end',
        margin: 8,
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#222',
        alignItems: 'center',
        justifyContent: 'center',
    },
    viewerPhoto: {
        flex: 1,
        width: '100%',
    },
    imageError: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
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
    captionToggleText: {
        fontSize: 13,
        fontWeight: '600',
        marginTop: 4,
    },
    taggedPeople: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
        marginTop: 10,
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
