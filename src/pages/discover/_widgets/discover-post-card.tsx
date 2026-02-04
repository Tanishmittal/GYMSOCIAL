import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Post } from '@/types';
import React from 'react';
import { Image, Platform, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface DiscoverPostCardProps {
    post: Post;
    forceSingleColumn?: boolean;
    preferredColumns?: number;
}

export function DiscoverPostCard({ post, forceSingleColumn, preferredColumns }: DiscoverPostCardProps) {
    const { width } = useWindowDimensions();
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');

    // Calculate available content width accounting for sidebars on Web
    let availableWidth = width;
    if (Platform.OS === 'web') {
        const isLargeScreen = width >= 1024;
        const isExtraLargeScreen = width >= 1200;

        if (isLargeScreen) {
            const pageMargins = width * 0.2; // 10% on each side
            const totalBodyWidth = Math.min(1600, width - pageMargins);
            const sidebarWidth = 240;
            const rightSidebarWidth = isExtraLargeScreen ? 320 : 0;
            availableWidth = totalBodyWidth - sidebarWidth - rightSidebarWidth;
        } else {
            // Mobile web - no sidebars in flow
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

    // Final card width accounting for container padding (16*2) and gaps (16 * (n-1))
    // We adjust padding for higher density (8*2) if 3 columns
    const containerPadding = numColumns >= 3 ? 24 : 32;
    const gaps = (numColumns - 1) * (numColumns >= 3 ? 8 : 16);
    const cardWidth = (availableWidth - containerPadding - gaps) / numColumns;

    return (
        <TouchableOpacity style={[styles.container, { width: cardWidth, backgroundColor: cardBg, borderColor }]}>
            <View style={styles.imageContainer}>
                <Image source={{ uri: post.imageUrl }} style={styles.image} />
                <View style={styles.engagementOverlay}>
                    <View style={styles.stat}>
                        <IconSymbol name="hand.raised.fill" size={12} color="white" />
                        <ThemedText style={styles.statText}>{post.likesCount}</ThemedText>
                    </View>
                </View>
            </View>
            <View style={styles.footer}>
                <Avatar source={post.user.avatar} size={20} />
                <ThemedText numberOfLines={1} style={styles.userName}>{post.user.name}</ThemedText>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
        marginBottom: 16,
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1,
        position: 'relative',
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
        gap: 8,
    },
    stat: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
    },
    statText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        gap: 6,
    },
    userName: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },
});
