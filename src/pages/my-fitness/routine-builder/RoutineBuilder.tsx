import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Exercise, FitnessTrackingService, RoutineExercise } from '@/services/fitness-tracking.service';
import React, { useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View
} from 'react-native';

interface RoutineBuilderProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
}

export function RoutineBuilder({ visible, onClose, userId }: RoutineBuilderProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const [routineName, setRoutineName] = useState('');
    const [selectedExercises, setSelectedExercises] = useState<Partial<RoutineExercise>[]>([]);
    const [isAddingExercise, setIsAddingExercise] = useState(false);
    const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);

    const handleSaveRoutine = async () => {
        if (!routineName.trim()) {
            Alert.alert('Error', 'Please enter a routine name');
            return;
        }

        const { data: routine, error } = await FitnessTrackingService.createRoutine(userId, routineName);
        if (error) {
            Alert.alert('Error', 'Failed to create routine');
            return;
        }

        if (routine) {
            let failedCount = 0;
            for (const item of selectedExercises) {
                if (item.exercise_id) {
                    const { error: addError } = await FitnessTrackingService.addExerciseToRoutine(routine.id, item.exercise_id, {
                        order_index: item.order_index,
                        target_sets: item.target_sets,
                        target_reps: item.target_reps,
                        weight_kg: item.weight_kg,
                        rest_seconds: item.rest_seconds
                    });
                    if (addError) failedCount += 1;
                }
            }
            if (failedCount > 0) {
                Alert.alert('Partial success', `${selectedExercises.length - failedCount} of ${selectedExercises.length} exercises saved. Please try again.`);
            } else {
                Alert.alert('Success', 'Routine created!');
                onClose();
            }
        }
    };

    const addExercise = (ex: Exercise) => {
        setSelectedExercises([
            ...selectedExercises,
            {
                exercise_id: ex.id,
                exercise: ex,
                order_index: selectedExercises.length,
                target_sets: 3,
                target_reps: '12',
                rest_seconds: 60
            }
        ]);
        setIsAddingExercise(false);
    };

    const removeExercise = (index: number) => {
        setSelectedExercises(selectedExercises.filter((_, i) => i !== index));
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={false}>
            <View style={[styles.container, { backgroundColor: bgColor }]}>
                {/* Header */}
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <Pressable onPress={onClose}>
                        <ThemedText style={{ color: primaryColor }}>Cancel</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.headerTitle}>New Routine</ThemedText>
                    <Pressable onPress={handleSaveRoutine}>
                        <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText>
                    </Pressable>
                </View>

                <ScrollView style={styles.content}>
                    <View style={styles.inputSection}>
                        <ThemedText style={styles.label}>Routine Name</ThemedText>
                        <TextInput
                            style={[styles.nameInput, { backgroundColor: cardBg, borderColor, color: textColor }]}
                            placeholder="e.g. Chest & Triceps"
                            placeholderTextColor={secondaryText}
                            value={routineName}
                            onChangeText={setRoutineName}
                        />
                    </View>

                    <View style={styles.exercisesSection}>
                        <View style={styles.sectionHeader}>
                            <ThemedText style={styles.sectionTitle}>Exercises</ThemedText>
                            <Pressable
                                style={[styles.addBtn, { backgroundColor: primaryColor }]}
                                onPress={async () => {
                                    const { data } = await FitnessTrackingService.getExercises();
                                    if (data) setAvailableExercises(data);
                                    setIsAddingExercise(true);
                                }}
                            >
                                <IconSymbol name="plus" size={16} color="#FFF" />
                                <ThemedText style={styles.addBtnText}>Add</ThemedText>
                            </Pressable>
                        </View>

                        {selectedExercises.map((item, index) => (
                            <View key={index} style={[styles.exerciseItem, { backgroundColor: cardBg, borderColor }]}>
                                <View style={styles.exerciseInfo}>
                                    <ThemedText style={styles.exerciseName}>{item.exercise?.name}</ThemedText>
                                    <Pressable onPress={() => removeExercise(index)}>
                                        <IconSymbol name="trash.fill" size={16} color={secondaryText} />
                                    </Pressable>
                                </View>
                                <View style={styles.exerciseSettings}>
                                    <View style={styles.settingBox}>
                                        <ThemedText style={styles.settingLabel}>Sets</ThemedText>
                                        <TextInput
                                            style={[styles.settingInput, { color: textColor }]}
                                            keyboardType="numeric"
                                            value={item.target_sets?.toString()}
                                            onChangeText={(val) => {
                                                const newEx = [...selectedExercises];
                                                newEx[index].target_sets = parseInt(val) || 0;
                                                setSelectedExercises(newEx);
                                            }}
                                        />
                                    </View>
                                    <View style={styles.settingBox}>
                                        <ThemedText style={styles.settingLabel}>Reps</ThemedText>
                                        <TextInput
                                            style={[styles.settingInput, { color: textColor }]}
                                            value={item.target_reps}
                                            onChangeText={(val) => {
                                                const newEx = [...selectedExercises];
                                                newEx[index].target_reps = val;
                                                setSelectedExercises(newEx);
                                            }}
                                        />
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                </ScrollView>

                {/* Search Exercise Modal */}
                <Modal visible={isAddingExercise} animationType="slide">
                    <View style={[styles.container, { backgroundColor: bgColor }]}>
                        <View style={[styles.header, { borderBottomColor: borderColor }]}>
                            <Pressable onPress={() => setIsAddingExercise(false)}>
                                <ThemedText style={{ color: primaryColor }}>Close</ThemedText>
                            </Pressable>
                            <ThemedText style={styles.headerTitle}>Add Exercise</ThemedText>
                            <View style={{ width: 40 }} />
                        </View>
                        <FlatList
                            data={availableExercises}
                            keyExtractor={item => item.id}
                            renderItem={({ item }) => (
                                <Pressable
                                    style={[styles.searchItem, { borderBottomColor: borderColor }]}
                                    onPress={() => addExercise(item)}
                                >
                                    <ThemedText style={styles.searchItemName}>{item.name}</ThemedText>
                                    <ThemedText style={{ color: secondaryText, fontSize: 12 }}>{item.category}</ThemedText>
                                </Pressable>
                            )}
                            contentContainerStyle={{ padding: 16 }}
                        />
                    </View>
                </Modal>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    inputSection: {
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    nameInput: {
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 12,
        fontSize: 16,
    },
    exercisesSection: {
        flex: 1,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        gap: 4,
    },
    addBtnText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: 'bold',
    },
    exerciseItem: {
        borderRadius: 12,
        padding: 12,
        marginBottom: 12,
        borderWidth: 1,
    },
    exerciseInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    exerciseName: {
        fontSize: 16,
        fontWeight: '600',
    },
    exerciseSettings: {
        flexDirection: 'row',
        gap: 16,
    },
    settingBox: {
        flex: 1,
    },
    settingLabel: {
        fontSize: 12,
        color: '#AAA',
        marginBottom: 4,
    },
    settingInput: {
        height: 36,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
        fontSize: 14,
        padding: 0,
    },
    searchItem: {
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    searchItemName: {
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 2,
    },
});
