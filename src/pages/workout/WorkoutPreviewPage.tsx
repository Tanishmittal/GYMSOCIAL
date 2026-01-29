import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Mock workout data (would come from service in production)
const MOCK_WORKOUT = {
    id: '1',
    title: 'Full Body Blast',
    description: 'A comprehensive full-body workout designed to build strength and endurance. Perfect for intermediate lifters looking to challenge themselves.',
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
    duration: '45 min',
    difficulty: 'Intermediate' as const,
    calories: 450,
    author: {
        name: 'Coach Mike',
        avatar: 'https://i.pravatar.cc/100?img=11',
    },
    exercises: [
        { name: 'Barbell Squat', sets: 4, reps: '8-10', restSeconds: 90 },
        { name: 'Bench Press', sets: 4, reps: '8-10', restSeconds: 90 },
        { name: 'Bent-Over Row', sets: 3, reps: '10-12', restSeconds: 60 },
        { name: 'Overhead Press', sets: 3, reps: '10-12', restSeconds: 60 },
        { name: 'Romanian Deadlift', sets: 3, reps: '10-12', restSeconds: 60 },
        { name: 'Plank', sets: 3, reps: '45 sec', restSeconds: 30 },
    ],
};

const difficultyColors: Record<string, string> = {
    Beginner: '#22C55E',
    Intermediate: '#F59E0B',
    Advanced: '#EF4444',
    Pro: '#8B5CF6',
};

export function WorkoutPreviewPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    const workout = MOCK_WORKOUT;
    const difficultyColor = difficultyColors[workout.difficulty] || secondaryColor;

    const handleStartWorkout = () => {
        router.push({ pathname: '/workout/player', params: { id: workout.id, title: workout.title } });
    };

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Workout"
                leftAction={{ icon: 'chevron.left', onPress: () => router.back() }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Hero Image */}
                <Image source={{ uri: workout.imageUrl }} style={styles.heroImage} />

                <View style={styles.content}>
                    {/* Title & Author */}
                    <ThemedText style={styles.title}>{workout.title}</ThemedText>
                    <View style={styles.authorRow}>
                        <Image source={{ uri: workout.author.avatar }} style={styles.authorAvatar} />
                        <ThemedText style={[styles.authorName, { color: secondaryColor }]}>
                            by {workout.author.name}
                        </ThemedText>
                    </View>

                    {/* Stats Row */}
                    <View style={[styles.statsRow, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.stat}>
                            <IconSymbol name="timer" size={20} color={primaryColor} />
                            <ThemedText style={styles.statValue}>{workout.duration}</ThemedText>
                            <ThemedText style={[styles.statLabel, { color: secondaryColor }]}>Duration</ThemedText>
                        </View>
                        <View style={[styles.statDivider, { backgroundColor: borderColor }]} />
                        <View style={styles.stat}>
                            <IconSymbol name="bolt.fill" size={20} color={difficultyColor} />
                            <ThemedText style={[styles.statValue, { color: difficultyColor }]}>{workout.difficulty}</ThemedText>
                            <ThemedText style={[styles.statLabel, { color: secondaryColor }]}>Level</ThemedText>
                        </View>
                        <View style={[styles.statDivider, { backgroundColor: borderColor }]} />
                        <View style={styles.stat}>
                            <IconSymbol name="flame.fill" size={20} color="#EF4444" />
                            <ThemedText style={styles.statValue}>{workout.calories}</ThemedText>
                            <ThemedText style={[styles.statLabel, { color: secondaryColor }]}>Calories</ThemedText>
                        </View>
                    </View>

                    {/* Description */}
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>About</ThemedText>
                        <ThemedText style={[styles.description, { color: secondaryColor }]}>
                            {workout.description}
                        </ThemedText>
                    </View>

                    {/* Exercises List */}
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>Exercises ({workout.exercises.length})</ThemedText>
                        {workout.exercises.map((exercise, index) => (
                            <View key={index} style={[styles.exerciseRow, { borderBottomColor: borderColor }]}>
                                <View style={[styles.exerciseNumber, { backgroundColor: primaryColor + '20' }]}>
                                    <ThemedText style={[styles.exerciseNumberText, { color: primaryColor }]}>
                                        {index + 1}
                                    </ThemedText>
                                </View>
                                <View style={styles.exerciseInfo}>
                                    <ThemedText style={styles.exerciseName}>{exercise.name}</ThemedText>
                                    <ThemedText style={[styles.exerciseDetails, { color: secondaryColor }]}>
                                        {exercise.sets} sets × {exercise.reps}
                                    </ThemedText>
                                </View>
                                <ThemedText style={[styles.restTime, { color: secondaryColor }]}>
                                    {exercise.restSeconds}s rest
                                </ThemedText>
                            </View>
                        ))}
                    </View>
                </View>
            </ScrollView>

            {/* Start Button */}
            <View style={[styles.footer, { backgroundColor: cardBg, borderTopColor: borderColor }]}>
                <TouchableOpacity
                    style={[styles.startButton, { backgroundColor: primaryColor }]}
                    onPress={handleStartWorkout}
                >
                    <IconSymbol name="play.fill" size={20} color="#fff" />
                    <ThemedText style={styles.startButtonText}>Start Workout</ThemedText>
                </TouchableOpacity>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    heroImage: {
        width: '100%',
        height: 220,
    },
    content: {
        padding: 20,
        paddingBottom: 100,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    authorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    authorAvatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        marginRight: 8,
    },
    authorName: {
        fontSize: 14,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 24,
    },
    stat: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 6,
    },
    statLabel: {
        fontSize: 12,
        marginTop: 2,
    },
    statDivider: {
        width: 1,
        height: '100%',
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    description: {
        fontSize: 14,
        lineHeight: 22,
    },
    exerciseRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    exerciseNumber: {
        width: 32,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    exerciseNumberText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    exerciseInfo: {
        flex: 1,
    },
    exerciseName: {
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 2,
    },
    exerciseDetails: {
        fontSize: 13,
    },
    restTime: {
        fontSize: 12,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        borderTopWidth: 1,
    },
    startButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        gap: 8,
    },
    startButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
