import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Post } from '@/types';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, Platform, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface DiscoverPostCardProps {
    post: Post;
    forceSingleColumn?: boolean;
    preferredColumns?: number;
    onPress?: () => void;
}

export function DiscoverPostCard({ post, forceSingleColumn, preferredColumns, onPress }: DiscoverPostCardProps) {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    // Calculate available content width accounting for sidebars on Web
    let availableWidth = width;
    if (Platform.OS === 'web') {
        const isLargeScreen = width >= 1024;
        const isExtraLargeScreen = width >= 1200;

        if (isLargeScreen) {
            const pageMargins = width * 0.2;
            const totalBodyWidth = Math.min(1600, width - pageMargins);
            const sidebarWidth = 240;
            const rightSidebarWidth = isExtraLargeScreen ? 320 : 0;
            availableWidth = totalBodyWidth - sidebarWidth - rightSidebarWidth;
        } else {
            availableWidth = width;
        }
    } else {
        availableWidth = width;
    }

    // Responsive column count
    let numColumns = preferredColumns || 2;
    if (forceSingleColumn) {
        numColumns = 1;
    } else if (!preferredColumns) {
        if (availableWidth >= 1000) {
            numColumns = 4;
        } else if (availableWidth >= 600) {
            numColumns = 3;
        }
    }

    const containerPadding = numColumns >= 3 ? 24 : 32;
    const gaps = (numColumns - 1) * (numColumns >= 3 ? 8 : 12);
    const cardWidth = Math.max(100, (availableWidth - containerPadding - gaps) / numColumns);

    const handlePress = () => {
        if (onPress) {
            onPress();
        } else if (post.id) {
            router.push({ pathname: '/post/[id]' as any, params: { id: post.id } });
        }
    };

    return (
        <TouchableOpacity
            style={[styles.container, { width: cardWidth, backgroundColor: cardBg, borderColor }]}
            activeOpacity={0.88}
            onPress={handlePress}
        >
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: post.imageUrl }}
                    style={styles.image}
                    resizeMode="cover"
                />
                <View style={styles.engagementOverlay}>
                    <View style={styles.stat}>
                        <IconSymbol name="hand.raised.fill" size={11} color="white" />
                        <ThemedText style={styles.statText}>{post.likesCount || 0}</ThemedText>
                    </View>
                    {post.commentsCount !== undefined && post.commentsCount > 0 ? (
                        <View style={styles.stat}>
                            <IconSymbol name="bubble.left.fill" size={11} color="white" />
                            <ThemedText style={styles.statText}>{post.commentsCount}</ThemedText>
                        </View>
                    ) : null}
                </View>
            </View>
            <View style={styles.footer}>
                <Avatar source={post.user?.avatar} size={18} />
                <ThemedText numberOfLines={1} style={styles.userName}>
                    {post.user?.name || 'Athlete'}
                </ThemedText>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        borderWidth: 1,
        overflow: 'hidden',
        marginBottom: 10,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1.02,
        position: 'relative',
        backgroundColor: '#000000',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    engagementOverlay: {
        position: 'absolute',
        bottom: 8,
        left: 8,
        flexDirection: 'row',
        gap: 6,
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(0,0,0,0.72)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
    },
    statText: {
        color: '#FFFFFF',
        fontSize: 10.5,
        fontWeight: '800',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 8,
        gap: 6,
    },
    userName: {
        fontSize: 11.5,
        fontWeight: '700',
        flex: 1,
    },
});

