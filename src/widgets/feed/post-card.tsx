import { calculateLikeState } from '@/domains';
import { Avatar } from '@/elements/avatar';
import { Badge } from '@/elements/badge';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { CommentSheet } from './comment-sheet';
import { ActionItem, PostActionMenu } from './post-action-menu';

interface PostCardProps {
    post: Post;
    onCommentPosted?: () => void;
}

export function PostCard({ post, onCommentPosted }: PostCardProps) {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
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
        name: post.user.name,
        avatar: post.user.avatar,
        isGym: false,
        onPress: handleUserPress,
    }, [post.gym, post.user.name, post.user.avatar, handleGymPress, handleUserPress]);

    const postImageSource = React.useMemo(() => post.imageUrl ? { uri: post.imageUrl } : null, [post.imageUrl]);

    const handleShare = async () => {
        try {
            const shareMessage = `${post.user.name}: ${post.content}${post.imageUrl ? `\n\nView Media: ${post.imageUrl}` : ''}`;
            await Share.share({
                message: shareMessage,
                url: post.imageUrl, // iOS only usually
            });
        } catch (error) {
            console.error('Error sharing post:', error);
        }
    };

    const handleCopyLink = async () => {
        if (post.imageUrl || post.videoUrl) {
            await Clipboard.setStringAsync(post.videoUrl || post.imageUrl || '');
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            console.log('Link copied to clipboard');
        }
    };

    const handleDeletePost = async () => {
        const { error } = await SocialService.deletePost(post.id);
        if (!error && onCommentPosted) {
            onCommentPosted(); // Trigger refresh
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
            // Add follow/unfollow option for other users' posts
            actions.push({
                label: isFollowing ? 'Unfollow' : 'Follow',
                icon: isFollowing ? 'person.badge.minus' : 'person.badge.plus',
                onPress: handleFollow
            });
            actions.push({
                label: 'Mute User',
                icon: 'speaker.slash.fill',
                onPress: () => Alert.alert('User Muted', `You will see fewer posts from ${post.user.name}.`)
            });
            actions.push({
                label: 'Report Post',
                icon: 'flag.fill',
                color: dangerColor,
                onPress: () => Alert.alert('Post Reported', 'Thank you for keeping our community safe. Our moderation team will review this post.')
            });
        } else {
            // Add delete option for own posts
            actions.push({
                label: 'Delete Post',
                icon: 'trash.fill',
                color: dangerColor,
                onPress: handleDeletePost
            });
        }

        return actions;
    };

    const locationText = post.location || post.user?.location;

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.userInfo} onPress={displayIdentity.onPress}>
                    <Avatar source={displayIdentity.avatar} size={40} />
                    <View style={styles.userText}>
                        <View style={styles.nameRow}>
                            <ThemedText style={styles.name}>{displayIdentity.name}</ThemedText>
                            {displayIdentity.isGym ? (
                                <Badge label="Gym" variant="default" style={{ marginLeft: 6 }} />
                            ) : post.user.isVerified && (
                                <IconSymbol name="checkmark.seal.fill" size={14} color={textColor} style={styles.verifiedIcon} />
                            )}
                        </View>
                        <ThemedText style={[styles.meta, { color: secondaryColor }]}>
                            {post.timeAgo}{locationText ? ` • ${locationText}` : ''}
                        </ThemedText>
                    </View>
                </TouchableOpacity>

                <View style={styles.headerActions}>
                    {!isOwnPost && !isFollowing && !displayIdentity.isGym && (
                        <TouchableOpacity onPress={handleFollow} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <ThemedText style={[styles.followButton, { color: primaryColor }]}>Follow</ThemedText>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => setActionMenuVisible(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <IconSymbol name="ellipsis" size={20} color={secondaryColor} />
                    </TouchableOpacity>
                </View>

            </View>

            {/* Image Container with Achievement Badge */}
            {(postImageSource || post.achievement) && (
                <View style={styles.imageContainer}>
                    {postImageSource && <Image source={postImageSource} style={styles.image} resizeMode="cover" />}
                    {post.achievement && (
                        <View style={styles.achievementOverlay}>
                            <Badge label={post.achievement} variant="achievement" icon="bolt.fill" />
                        </View>
                    )}
                </View>
            )}

            {/* Stats and Content */}
            {((post.stats && post.stats.length > 0) || post.content?.trim()) && (
                <View style={styles.content}>
                    {post.stats && post.stats.length > 0 && (
                        <View style={styles.statsRow}>
                            {post.stats.map((stat, index) => (
                                <Badge
                                    key={index}
                                    label={`${stat.value} ${stat.label}`}
                                    icon={stat.type === 'weight' ? 'ruler.fill' : 'bolt.fill'}
                                    style={styles.statBadge}
                                />
                            ))}
                        </View>
                    )}

                    {post.content?.trim() && (
                        <ThemedText style={styles.description}>
                            {post.content}
                        </ThemedText>
                    )}
                </View>
            )}

            {/* Engagement Bar */}
            <View style={[styles.engagementBar, { borderTopColor: borderColor }]}>
                <View style={styles.leftEngagement}>
                    <TouchableOpacity style={styles.engagementItem} onPress={handleLike}>
                        <IconSymbol
                            name={liked ? "heart.fill" : "heart"}
                            size={20}
                            color={liked ? accentColor : secondaryColor}
                        />
                        <ThemedText style={[styles.engagementCount, { color: liked ? accentColor : secondaryColor }]}>
                            {likesCount}
                        </ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.engagementItem}
                        onPress={() => setCommentSheetVisible(true)}
                    >
                        <IconSymbol name="message.fill" size={20} color={secondaryColor} />
                        <ThemedText style={[styles.engagementCount, { color: secondaryColor }]}>{post.commentsCount}</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.engagementItem} onPress={handleShare}>
                        <IconSymbol name="share.fill" size={20} color={secondaryColor} />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.engagementItem} onPress={handleSavePost}>
                    <IconSymbol
                        name={saved ? "bookmark.fill" : "bookmark"}
                        size={20}
                        color={saved ? textColor : secondaryColor}
                    />
                </TouchableOpacity>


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

const styles = StyleSheet.create({
    container: {
        maxWidth: 500,
        width: '100%',
        alignSelf: 'center',
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userText: {
        marginLeft: 12,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    name: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    followButton: {
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 8,
    },
    followingButton: {
        color: '#666',
    },
    verifiedIcon: {
        marginLeft: 4,
    },
    meta: {
        fontSize: 12,
    },
    imageContainer: {
        position: 'relative',
        width: '100%',
        aspectRatio: 1,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    achievementOverlay: {
        position: 'absolute',
        top: 12,
        left: 12,
    },
    content: {
        padding: 12,
    },
    statsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 8,
    },
    statBadge: {
        marginRight: 8,
        marginBottom: 4,
    },
    description: {
        fontSize: 14,
        lineHeight: 20,
    },
    engagementBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
    },
    leftEngagement: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    engagementItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 16,
    },
    engagementCount: {
        marginLeft: 4,
        fontSize: 14,
        fontWeight: '500',
    },
});
