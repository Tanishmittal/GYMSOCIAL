import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { Post } from '@/types';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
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

    const handleUserPress = () => {
        router.push({ pathname: '/user/[id]', params: { id: post.userId } });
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
                    <TouchableOpacity style={styles.engagementItem}>
                        <IconSymbol name="hand.raised.fill" size={20} color={secondaryColor} />
                        <ThemedText style={[styles.engagementCount, { color: secondaryColor }]}>{post.likesCount}</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.engagementItem}
                        onPress={() => setCommentSheetVisible(true)}
                    >
                        <IconSymbol name="message.fill" size={20} color={secondaryColor} />
                        <ThemedText style={[styles.engagementCount, { color: secondaryColor }]}>{post.commentsCount}</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.engagementItem}>
                        <IconSymbol name="share.fill" size={20} color={secondaryColor} />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={[styles.highFiveButton, { backgroundColor: highFiveColor }]}>
                    <ThemedText style={styles.highFiveText}>High-Five</ThemedText>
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
        marginHorizontal: 16,
        marginBottom: 16,
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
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
        maxHeight: 400,
    },
    image: {
        width: '100%',
        height: '100%',
        objectFit: 'contain',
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
        borderTopWidth: 1,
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
