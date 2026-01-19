import React from 'react';
import { StyleSheet, View, Image, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'expo-router';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Gym } from '@/types';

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
                <Image source={{ uri: gym.imageUrl }} style={styles.image} />
                {gym.badge && (
                    <View style={styles.badgeOverlay}>
                        <Badge label={gym.badge} variant="achievement" />
                    </View>
                )}
            </View>
            <View style={styles.content}>
                <View style={styles.nameRow}>
                    <ThemedText style={styles.name}>{gym.name}</ThemedText>
                    <View style={styles.ratingRow}>
                        <IconSymbol name="star.fill" size={14} color="#FF9500" />
                        <ThemedText style={styles.rating}>{gym.rating}</ThemedText>
                    </View>
                </View>
                <ThemedText style={[styles.meta, { color: secondaryColor }]}>
                    {gym.distance} • {gym.tags.join(', ')}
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
    name: {
        fontSize: 16,
        fontWeight: 'bold',
        flex: 1,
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
