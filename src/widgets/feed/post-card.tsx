import { calculateLikeState } from '@/domains';
import { Avatar } from '@/elements/avatar';
import { Badge } from '@/elements/badge';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { CommentSheet } from './comment-sheet';
import { PostActionMenu } from './post-action-menu';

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
    const highFiveColor = useThemeColor({}, 'highFive');
    const router = useRouter();
    const { user } = useAuth();
    const currentUserId = user?.id ?? null;
    const [isCommentSheetVisible, setCommentSheetVisible] = useState(false);
    const [isActionMenuVisible, setActionMenuVisible] = useState(false);

    // Optimistic Like State
    const [liked, setLiked] = useState(post.hasLiked || false);
    const [likesCount, setLikesCount] = useState(post.likesCount);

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

    const handleUserPress = () => {
        router.push({ pathname: '/user/[id]', params: { id: post.userId } });
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: `${post.user.name}: ${post.content}`,
            });
        } catch (error) {
            console.error('Error sharing post:', error);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.userInfo} onPress={handleUserPress}>
                    <Avatar source={post.user.avatar} size={40} />
                    <View style={styles.userText}>
                        <View style={styles.nameRow}>
                            <ThemedText style={styles.name}>{post.user.name}</ThemedText>
                            {post.user.isVerified && (
                                <IconSymbol name="checkmark.seal.fill" size={14} color="#007AFF" style={styles.verifiedIcon} />
                            )}
                        </View>
                        <ThemedText style={[styles.meta, { color: secondaryColor }]}>
                            {post.timeAgo} • {post.location || post.user.location}
                        </ThemedText>
                    </View>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setActionMenuVisible(true)}>
                    <IconSymbol name="ellipsis" size={20} color={secondaryColor} />
                </TouchableOpacity>
            </View>

            {/* Image Container with Achievement Badge */}
            <View style={styles.imageContainer}>
                <Image source={{ uri: post.imageUrl }} style={styles.image} />
                {post.achievement && (
                    <View style={styles.achievementOverlay}>
                        <Badge label={post.achievement} variant="achievement" icon="bolt.fill" />
                    </View>
                )}
            </View>

            {/* Stats and Content */}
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

                <ThemedText style={styles.description}>
                    {post.content}
                </ThemedText>
            </View>

            {/* Engagement Bar */}
            <View style={[styles.engagementBar, { borderTopColor: borderColor }]}>
                <View style={styles.leftEngagement}>
                    <TouchableOpacity style={styles.engagementItem} onPress={handleLike}>
                        <IconSymbol
                            name="hand.raised.fill"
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

                <TouchableOpacity
                    style={[styles.highFiveButton, { backgroundColor: liked ? accentColor : highFiveColor }]}
                    onPress={handleLike}
                >
                    <ThemedText style={styles.highFiveText}>{liked ? 'Liked' : 'High-Five'}</ThemedText>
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
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 16,
        borderBottomWidth: 1,

        maxWidth: 500,
        width: '100%',
        alignSelf: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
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
        objectFit: 'cover',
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
        // borderTopColor is now applied dynamically via style prop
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
    highFiveButton: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    highFiveText: {
        color: 'white',
        fontSize: 14,
        fontWeight: 'bold',
    },
});
