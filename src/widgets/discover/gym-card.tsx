import { Badge } from '@/elements/badge';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Gym } from '@/types';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface GymCardProps {
    gym: Gym;
    fullWidth?: boolean;
}

export function GymCard({ gym, fullWidth }: GymCardProps) {
    const router = useRouter();
    const cardBg = useThemeColor({}, 'card');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <TouchableOpacity
            onPress={() => router.push(`/gym/${gym.id}`)}
            style={[
                styles.container,
                { backgroundColor: cardBg, borderColor },
                fullWidth && styles.fullWidth
            ]}
        >
            <View style={styles.imageContainer}>
                <Image source={{ uri: gym.imageUrl || (gym as any).image_url }} style={styles.image} />
                {gym.badge && (
                    <View style={styles.badgeOverlay}>
                        <Badge label={gym.badge} variant="achievement" />
                    </View>
                )}
            </View>
            <View style={styles.content}>
                <View style={styles.nameRow}>
                    <View style={styles.nameWithLogo}>
                        {gym.logoUrl && (
                            <Image
                                source={{ uri: gym.logoUrl }}
                                style={styles.logo}
                            />
                        )}
                        <ThemedText style={styles.name}>{gym.name}</ThemedText>
                    </View>
                    <View style={styles.ratingRow}>
                        <IconSymbol name="star.fill" size={14} color="#FF9500" />
                        <ThemedText style={styles.rating}>{gym.rating}</ThemedText>
                    </View>
                </View>
                {gym.location && (
                    <ThemedText numberOfLines={1} style={[styles.location, { color: secondaryColor }]}>
                        {gym.location}
                    </ThemedText>
                )}
                <ThemedText style={[styles.meta, { color: secondaryColor }]}>
                    {gym.distance || ''}{gym.tags?.length ? ` • ${gym.tags.join(', ')}` : ''}
                </ThemedText>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 280,
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
        marginRight: 16,
    },
    fullWidth: {
        width: '100%',
        marginRight: 0,
        marginBottom: 16,
    },
    imageContainer: {
        width: '100%',
        height: 160,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    badgeOverlay: {
        position: 'absolute',
        top: 12,
        left: 12,
    },
    content: {
        padding: 12,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    nameWithLogo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
    },
    logo: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#f0f0f0',
    },
    name: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    location: {
        fontSize: 12,
        marginBottom: 4,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    rating: {
        fontSize: 14,
        fontWeight: '600',
    },
    meta: {
        fontSize: 12,
    },
});
