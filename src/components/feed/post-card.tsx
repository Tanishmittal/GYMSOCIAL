import { useThemeColor } from '@/hooks/use-theme-color';
import { Post } from '@/types';
import React from 'react';
import { Dimensions, Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { IconSymbol } from '@/components/ui/icon-symbol';

const { width } = Dimensions.get('window');

interface PostCardProps {
    post: Post;
}

export function PostCard({ post }: PostCardProps) {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor }]}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.userInfo}>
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
                </View>
                <TouchableOpacity>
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
            <View style={styles.engagementBar}>
                <View style={styles.leftEngagement}>
                    <TouchableOpacity style={styles.engagementItem}>
                        <IconSymbol name="hand.raised.fill" size={20} color={secondaryColor} />
                        <ThemedText style={[styles.engagementCount, { color: secondaryColor }]}>{post.likesCount}</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.engagementItem}>
                        <IconSymbol name="message.fill" size={20} color={secondaryColor} />
                        <ThemedText style={[styles.engagementCount, { color: secondaryColor }]}>{post.commentsCount}</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.engagementItem}>
                        <IconSymbol name="share.fill" size={20} color={secondaryColor} />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={[styles.highFiveButton, { backgroundColor: '#101828' }]}>
                    <ThemedText style={styles.highFiveText}>High-Five</ThemedText>
                </TouchableOpacity>
            </View>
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
        borderTopColor: '#F2F4F7',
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
