import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Workout } from '@/types';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface WorkoutCardProps {
    workout: Workout;
    fullWidth?: boolean;
}

export function WorkoutCard({ workout, fullWidth }: WorkoutCardProps) {
    const router = useRouter();
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');

    const handlePress = () => {
        router.push({ pathname: '/workout/[id]', params: { id: workout.id } });
    };

    const imageUrl = (workout as any).imageUrl || workout.image;

    return (
        <TouchableOpacity
            style={[
                styles.container,
                { borderColor },
                fullWidth && styles.fullWidth,
            ]}
            activeOpacity={0.88}
            onPress={handlePress}
        >
            {imageUrl ? (
                <Image
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    resizeMode="cover"
                />
            ) : (
                <View style={styles.imagePlaceholder}>
                    <IconSymbol name="dumbbell.fill" size={32} color={secondaryColor} />
                </View>
            )}

            <LinearGradient
                colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.85)']}
                style={styles.overlay}
            >
                <View style={styles.topBadges}>
                    {workout.difficulty ? (
                        <View style={styles.difficultyBadge}>
                            <ThemedText style={styles.difficultyText}>{workout.difficulty}</ThemedText>
                        </View>
                    ) : <View />}
                </View>

                <View style={styles.bottomInfo}>
                    <ThemedText numberOfLines={2} style={styles.title}>
                        {workout.title}
                    </ThemedText>
                    <View style={styles.metaRow}>
                        {workout.duration ? (
                            <View style={styles.metaItem}>
                                <IconSymbol name="timer" size={12} color="rgba(255,255,255,0.8)" />
                                <ThemedText style={styles.metaText}>{workout.duration}</ThemedText>
                            </View>
                        ) : null}
                        {workout.category ? (
                            <View style={styles.metaItem}>
                                <IconSymbol name="dumbbell.fill" size={12} color="rgba(255,255,255,0.8)" />
                                <ThemedText style={styles.metaText}>{workout.category}</ThemedText>
                            </View>
                        ) : null}
                    </View>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 195,
        height: 240,
        borderRadius: 22,
        overflow: 'hidden',
        marginRight: 12,
        borderWidth: 1,
        backgroundColor: '#000000',
    },
    fullWidth: {
        width: '100%',
        height: 180,
        marginRight: 0,
        marginBottom: 14,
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
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
        padding: 14,
    },
    topBadges: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
    },
    difficultyBadge: {
        backgroundColor: 'rgba(0,0,0,0.7)',
        paddingHorizontal: 9,
        paddingVertical: 3.5,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    difficultyText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    bottomInfo: {
        gap: 6,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '900',
        lineHeight: 19,
        letterSpacing: -0.2,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        color: 'rgba(255,255,255,0.88)',
        fontSize: 11,
        fontWeight: '600',
    },
});

