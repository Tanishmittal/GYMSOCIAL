import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Set {
    id: string;
    weight: string;
    reps: string;
    isCompleted: boolean;
}

interface Exercise {
    id: string;
    name: string;
    sets: Set[];
}

const MOCK_ACTIVE_WORKOUT: Exercise[] = [
    {
        id: 'e1',
        name: 'Barbell Bench Press',
        sets: [
            { id: 's1', weight: '135', reps: '12', isCompleted: true },
            { id: 's2', weight: '135', reps: '10', isCompleted: false },
            { id: 's3', weight: '135', reps: '8', isCompleted: false },
        ]
    },
    {
        id: 'e2',
        name: 'Incline Dumbbell Fly',
        sets: [
            { id: 's4', weight: '45', reps: '12', isCompleted: false },
            { id: 's5', weight: '45', reps: '12', isCompleted: false },
        ]
    }
];

export default function WorkoutPlayerScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { id, title = 'Active Session' } = useLocalSearchParams();

    const [seconds, setSeconds] = useState(0);
    const [exercises, setExercises] = useState(MOCK_ACTIVE_WORKOUT);
    const [isResting, setIsResting] = useState(false);
    const [restSeconds, setRestSeconds] = useState(60);

    const accentColor = useThemeColor({}, 'accent');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const successColor = '#12B76A';

    // Global Session Timer
    useEffect(() => {
        const interval = setInterval(() => {
            setSeconds(s => s + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Rest Timer
    useEffect(() => {
        let interval: any;
        if (isResting && restSeconds > 0) {
            interval = setInterval(() => {
                setRestSeconds(s => s - 1);
            }, 1000);
        } else if (restSeconds === 0) {
            setIsResting(false);
            setRestSeconds(60);
        }
        return () => clearInterval(interval);
    }, [isResting, restSeconds]);

    const formatTime = (totalSeconds: number) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const toggleSet = (exerciseId: string, setId: string) => {
        setExercises(prev => prev.map(ex => {
            if (ex.id !== exerciseId) return ex;
            return {
                ...ex,
                sets: ex.sets.map(s => {
                    if (s.id !== setId) return s;
                    const willComplete = !s.isCompleted;
                    if (willComplete) {
                        setIsResting(true);
                        setRestSeconds(60);
                    }
                    return { ...s, isCompleted: willComplete };
                })
            };
        }));
    };

    const handleFinish = () => {
        Alert.alert(
            "Finish Workout?",
            "Your progress will be saved to your history.",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Finish", onPress: () => router.push('/(tabs)/my-fitness') }
            ]
        );
    };

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            {/* Player Header */}
            <View style={[styles.header, { borderBottomColor: borderColor }]}>
                <View>
                    <ThemedText style={styles.headerTitle}>{title}</ThemedText>
                    <ThemedText style={[styles.timer, { color: accentColor }]}>
                        {formatTime(seconds)}
                    </ThemedText>
                </View>
                <TouchableOpacity style={[styles.finishButton, { backgroundColor: accentColor }]} onPress={handleFinish}>
                    <ThemedText style={styles.finishText}>Finish</ThemedText>
                </TouchableOpacity>
            </View>

            {isResting && (
                <View style={[styles.restOverlay, { backgroundColor: 'rgba(46, 144, 250, 0.1)' }]}>
                    <IconSymbol name="timer" size={20} color={accentColor} />
                    <ThemedText style={[styles.restText, { color: accentColor }]}>
                        Rest Timer: {formatTime(restSeconds)}
                    </ThemedText>
                    <TouchableOpacity onPress={() => setIsResting(false)}>
                        <ThemedText style={[styles.skipRest, { color: secondaryColor }]}>Skip</ThemedText>
                    </TouchableOpacity>
                </View>
            )}

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {exercises.map((exercise) => (
                    <View key={exercise.id} style={styles.exerciseSection}>
                        <ThemedText style={styles.exerciseName}>{exercise.name}</ThemedText>

                        <View style={styles.setContainer}>
                            <View style={styles.setLabels}>
                                <ThemedText style={[styles.label, { color: secondaryColor }]}>SET</ThemedText>
                                <ThemedText style={[styles.label, { color: secondaryColor, flex: 1, textAlign: 'center' }]}>LBS</ThemedText>
                                <ThemedText style={[styles.label, { color: secondaryColor, flex: 1, textAlign: 'center' }]}>REPS</ThemedText>
                                <View style={{ width: 44 }} />
                            </View>

                            {exercise.sets.map((set, index) => (
                                <View
                                    key={set.id}
                                    style={[
                                        styles.setRow,
                                        set.isCompleted && { backgroundColor: 'rgba(18, 183, 106, 0.05)' }
                                    ]}
                                >
                                    <ThemedText style={styles.setNumber}>{index + 1}</ThemedText>
                                    <TextInput
                                        style={[styles.setInput, { color: secondaryColor }]}
                                        value={set.weight}
                                        keyboardType="numeric"
                                    />
                                    <TextInput
                                        style={[styles.setInput, { color: secondaryColor }]}
                                        value={set.reps}
                                        keyboardType="numeric"
                                    />
                                    <TouchableOpacity
                                        style={[
                                            styles.checkButton,
                                            { backgroundColor: set.isCompleted ? successColor : 'rgba(150,150,150,0.1)' }
                                        ]}
                                        onPress={() => toggleSet(exercise.id, set.id)}
                                    >
                                        <IconSymbol
                                            name={set.isCompleted ? "checkmark" : "checkmark"}
                                            size={18}
                                            color={set.isCompleted ? "#FFF" : secondaryColor}
                                        />
                                    </TouchableOpacity>
                                </View>
                            ))}

                            <TouchableOpacity style={styles.addSetButton}>
                                <IconSymbol name="plus" size={16} color={accentColor} />
                                <ThemedText style={[styles.addSetText, { color: accentColor }]}>Add Set</ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>
                ))}
            </ScrollView>

            <View style={[styles.footer, { paddingBottom: insets.bottom + 20, borderTopColor: borderColor }]}>
                <TouchableOpacity style={styles.footerAction}>
                    <IconSymbol name="plus.circle.fill" size={24} color={accentColor} />
                    <ThemedText style={styles.footerLabel}>Add Exercise</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.footerAction} onPress={() => router.back()}>
                    <IconSymbol name="pause.fill" size={24} color={secondaryColor} />
                    <ThemedText style={styles.footerLabel}>Pause</ThemedText>
                </TouchableOpacity>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        opacity: 0.6,
    },
    timer: {
        fontSize: 28,
        fontWeight: '900',
        fontVariant: ['tabular-nums'],
    },
    finishButton: {
        paddingVertical: 10,
        paddingHorizontal: 24,
        borderRadius: 20,
    },
    finishText: {
        color: '#FFF',
        fontWeight: 'bold',
    },
    restOverlay: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        justifyContent: 'center',
        gap: 8,
    },
    restText: {
        fontWeight: 'bold',
        fontSize: 15,
    },
    skipRest: {
        fontWeight: 'bold',
        marginLeft: 10,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    exerciseSection: {
        marginBottom: 32,
    },
    exerciseName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    setContainer: {
        gap: 4,
    },
    setLabels: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        marginBottom: 8,
    },
    label: {
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    setRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        gap: 4,
    },
    setNumber: {
        width: 24,
        fontSize: 14,
        fontWeight: 'bold',
    },
    setInput: {
        flex: 1,
        textAlign: 'center',
        fontSize: 16,
        fontWeight: '600',
        paddingVertical: 4,
    },
    checkButton: {
        width: 44,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addSetButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        gap: 6,
        marginTop: 8,
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: 'rgba(150, 150, 150, 0.3)',
        borderRadius: 12,
    },
    addSetText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingTop: 20,
        borderTopWidth: 1,
        backgroundColor: 'rgba(255,255,255,0.02)',
    },
    footerAction: {
        alignItems: 'center',
        gap: 4,
    },
    footerLabel: {
        fontSize: 12,
        fontWeight: '600',
    }
});
