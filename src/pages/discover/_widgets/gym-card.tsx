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
    const imageUri = gym.imageUrl || (gym as any).image_url;
    const [failedImageUri, setFailedImageUri] = React.useState<string | null>(null);
    const imageFailed = Boolean(imageUri && failedImageUri === imageUri);

    const handlePress = () => {
        router.push({ pathname: '/gym/[id]', params: { id: gym.id } });
    };

    const hasDistance = Boolean(gym.distance);
    const hasTags = Boolean(gym.tags && gym.tags.length > 0);
    const rating = Number(gym.rating);
    const hasRating = Number.isFinite(rating) && rating > 0;

    return (
        <TouchableOpacity
            onPress={handlePress}
            activeOpacity={0.88}
            style={[
                styles.container,
                { backgroundColor: cardBg, borderColor },
                fullWidth && styles.fullWidth,
            ]}
        >
            <View style={[styles.imageContainer, { backgroundColor: cardBg }, fullWidth && styles.fullWidthImageContainer]}>
                {imageUri && !imageFailed ? (
                    <Image
                        source={{ uri: imageUri }}
                        style={styles.image}
                        resizeMode="cover"
                        onError={() => setFailedImageUri(imageUri)}
                    />
                ) : (
                    <View style={styles.imagePlaceholder}>
                        <IconSymbol name="dumbbell.fill" size={32} color={secondaryColor} />
                    </View>
                )}
                {gym.badge && (
                    <View style={styles.badgeOverlay}>
                        <Badge label={gym.badge} variant="achievement" />
                    </View>
                )}
                {hasDistance && (
                    <View style={styles.distancePill}>
                        <IconSymbol name="location.fill" size={10} color="#FFF" />
                        <ThemedText style={styles.distanceText}>{gym.distance}</ThemedText>
                    </View>
                )}
            </View>

            <View style={styles.content}>
                <View style={styles.headerRow}>
                    <ThemedText numberOfLines={1} style={styles.name}>
                        {gym.name}
                    </ThemedText>
                    {hasRating && (
                        <View style={styles.ratingBadge}>
                            <IconSymbol name="star.fill" size={11} color="#FFB800" />
                            <ThemedText style={styles.ratingText}>{gym.rating}</ThemedText>
                        </View>
                    )}
                </View>

                {gym.location ? (
                    <ThemedText numberOfLines={1} style={[styles.location, { color: secondaryColor }]}>
                        {gym.location}
                    </ThemedText>
                ) : null}

                {hasTags && (
                    <View style={styles.tagRow}>
                        {gym.tags!.slice(0, 3).map((tag, idx) => (
                            <View key={idx} style={[styles.tagChip, { borderColor }]}>
                                <ThemedText style={[styles.tagText, { color: secondaryColor }]}>
                                    {tag}
                                </ThemedText>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 260,
        borderRadius: 22,
        borderWidth: 1,
        overflow: 'hidden',
        marginRight: 12,
        marginBottom: 10,
    },
    fullWidth: {
        width: '100%',
        marginRight: 0,
        marginBottom: 14,
    },
    imageContainer: {
        width: '100%',
        height: 140,
        position: 'relative',
    },
    fullWidthImageContainer: {
        height: 160,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholder: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    badgeOverlay: {
        position: 'absolute',
        top: 10,
        left: 10,
    },
    distancePill: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(0,0,0,0.72)',
        paddingHorizontal: 8,
        paddingVertical: 3.5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    distanceText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '700',
    },
    content: {
        padding: 14,
        gap: 4,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    name: {
        fontSize: 15,
        fontWeight: '800',
        flex: 1,
        letterSpacing: -0.2,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(255,184,0,0.14)',
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 10,
    },
    ratingText: {
        fontSize: 11,
        fontWeight: '800',
        color: '#FFB800',
    },
    location: {
        fontSize: 12,
        fontWeight: '500',
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 6,
    },
    tagChip: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        borderWidth: 1,
        backgroundColor: 'rgba(255,255,255,0.04)',
    },
    tagText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
});

