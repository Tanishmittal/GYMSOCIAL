import React from 'react';
import { StyleSheet, View, Image, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { Badge } from '@/components/ui/badge';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Workout } from '@/types';
import { LinearGradient } from 'expo-linear-gradient';

interface WorkoutCardProps {
    workout: Workout;
    fullWidth?: boolean;
}

export function WorkoutCard({ workout, fullWidth }: WorkoutCardProps) {
    const borderColor = useThemeColor({}, 'border');

    return (
        <TouchableOpacity style={[
            styles.container,
            { borderColor },
            fullWidth && styles.fullWidth
        ]}>
            <Image source={{ uri: workout.imageUrl }} style={styles.image} />
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.8)']}
                style={styles.overlay}
            >
                <View style={styles.textContainer}>
                    <ThemedText style={styles.title}>{workout.title}</ThemedText>
                    <ThemedText style={styles.meta}>
                        {workout.duration} • {workout.difficulty}
                    </ThemedText>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 220,
        height: 280,
        borderRadius: 20,
        overflow: 'hidden',
        marginRight: 16,
    },
    fullWidth: {
        width: '100%',
        height: 180,
        marginRight: 0,
        marginBottom: 16,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.35)',
        justifyContent: 'flex-end',
        padding: 16,
    },
    textContainer: {
        gap: 2,
    },
    title: {
        color: 'white',
        fontSize: 18,
        fontWeight: '900',
    },
    meta: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 13,
        fontWeight: '500',
    },
});
