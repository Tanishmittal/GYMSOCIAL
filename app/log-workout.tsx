import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ExerciseSummary {
    id: string;
    name: string;
    sets: string;
    reps: string;
    weight: string;
    unit: 'lbs' | 'kg';
}

const INITIAL_EXERCISE: ExerciseSummary = {
    id: '1',
    name: '',
    sets: '',
    reps: '',
    weight: '',
    unit: 'lbs'
};

export default function LogWorkoutScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();

    // Workout Form State
    const [title, setTitle] = useState('');
    const [type, setType] = useState('Strength Training');
    const [duration, setDuration] = useState('');
    const [calories, setCalories] = useState('');
    const [notes, setNotes] = useState('');
    const [exercises, setExercises] = useState<ExerciseSummary[]>([INITIAL_EXERCISE]);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const placeholderColor = useThemeColor({}, 'icon');

    const handleAddExercise = () => {
        setExercises([...exercises, {
            ...INITIAL_EXERCISE,
            id: Date.now().toString(),
            unit: 'lbs'
        }]);
    };

    const updateExercise = (id: string, field: keyof ExerciseSummary, value: string) => {
        setExercises(prev => prev.map(ex => ex.id === id ? { ...ex, [field]: value } : ex));
    };

    const removeExercise = (id: string) => {
        if (exercises.length > 1) {
            setExercises(prev => prev.filter(ex => ex.id !== id));
        }
    };

    const handleSave = () => {
        // Save logic to be implemented with Supabase
        router.back();
    };

    // Responsive check for modal sizing
    const isLargeScreen = width >= 768;

    return (
        <ThemedView style={[
            styles.container,
            { backgroundColor },
            isLargeScreen && styles.modalCentered
        ]}>
            {/* Header / Modal Top Bar */}
            <View style={[styles.header, { marginTop: isLargeScreen ? 20 : insets.top, borderColor }]}>
                <View style={styles.headerTitleRow}>
                    <Ionicons name="barbell" size={24} color={primaryColor} />
                    <ThemedText style={styles.headerTitle}>Log Your Workout</ThemedText>
                </View>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="close" size={24} color={textColor} />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={[styles.scrollContent, isLargeScreen && styles.scrollContentLarge]}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >

                    {/* Toggle Switch */}
                    <View style={[styles.toggleContainer, { backgroundColor: cardColor, borderColor }]}>
                        <TouchableOpacity style={[styles.toggleButton, styles.activeToggle, { backgroundColor: backgroundColor, borderColor }]}>
                            <Ionicons name="create-outline" size={16} color={textColor} style={{ marginRight: 6 }} />
                            <ThemedText style={[styles.toggleTextActive, { color: textColor }]}>Log Workout</ThemedText>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.toggleButton}>
                            <Ionicons name="copy-outline" size={16} color={secondaryText} style={{ marginRight: 6 }} />
                            <ThemedText style={[styles.toggleTextInactive, { color: secondaryText }]}>Templates</ThemedText>
                        </TouchableOpacity>
                    </View>

                    {/* Main Details Form */}
                    <View style={styles.formRow}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                            <ThemedText style={[styles.label, { color: secondaryText }]}>Workout Title *</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: cardColor, borderColor, color: textColor }]}
                                placeholder="e.g., Morning Leg Day"
                                placeholderTextColor={placeholderColor}
                                value={title}
                                onChangeText={setTitle}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <ThemedText style={[styles.label, { color: secondaryText }]}>Workout Type</ThemedText>
                            <View style={[styles.input, { backgroundColor: cardColor, borderColor, justifyContent: 'center' }]}>
                                <ThemedText style={{ color: textColor }}>Strength Training</ThemedText>
                                <Ionicons name="chevron-down" size={16} color={placeholderColor} style={{ position: 'absolute', right: 12 }} />
                            </View>
                        </View>
                    </View>

                    <View style={styles.formRow}>
                        <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
                            <ThemedText style={[styles.label, { color: secondaryText }]}>Duration (min)</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: cardColor, borderColor, color: textColor }]}
                                placeholder="45"
                                placeholderTextColor={placeholderColor}
                                keyboardType="numeric"
                                value={duration}
                                onChangeText={setDuration}
                            />
                        </View>
                        <View style={[styles.inputGroup, { flex: 1 }]}>
                            <ThemedText style={[styles.label, { color: secondaryText }]}>Calories Burned</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: cardColor, borderColor, color: textColor }]}
                                placeholder="300"
                                placeholderTextColor={placeholderColor}
                                keyboardType="numeric"
                                value={calories}
                                onChangeText={setCalories}
                            />
                        </View>
                    </View>

                    {/* Exercises Section */}
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>Exercises</ThemedText>
                        <TouchableOpacity style={[styles.addButton, { backgroundColor: cardColor }]} onPress={handleAddExercise}>
                            <Ionicons name="add" size={16} color={textColor} />
                            <ThemedText style={[styles.addButtonText, { color: textColor }]}>Add Exercise</ThemedText>
                        </TouchableOpacity>
                    </View>

                    {exercises.map((exercise, index) => (
                        <View key={exercise.id} style={[styles.exerciseCard, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.exerciseCardHeader}>
                                <ThemedText style={[styles.exerciseIndex, { color: secondaryText }]}>Exercise {index + 1}</ThemedText>
                                <TouchableOpacity onPress={() => removeExercise(exercise.id)}>
                                    <Ionicons name="close" size={18} color="#F04438" />
                                </TouchableOpacity>
                            </View>

                            <TextInput
                                style={[styles.input, { backgroundColor: backgroundColor, borderColor, color: textColor, marginBottom: 12 }]}
                                placeholder="Exercise name (e.g., Bench Press)"
                                placeholderTextColor={placeholderColor}
                                value={exercise.name}
                                onChangeText={(v) => updateExercise(exercise.id, 'name', v)}
                            />

                            <View style={styles.statsRow}>
                                <View style={styles.statInputGroup}>
                                    <ThemedText style={[styles.label, { color: secondaryText }]}>Sets</ThemedText>
                                    <TextInput
                                        style={[styles.input, { backgroundColor: backgroundColor, borderColor, color: textColor }]}
                                        placeholder="3"
                                        placeholderTextColor={placeholderColor}
                                        keyboardType="numeric"
                                        value={exercise.sets}
                                        onChangeText={(v) => updateExercise(exercise.id, 'sets', v)}
                                    />
                                </View>
                                <View style={styles.statInputGroup}>
                                    <ThemedText style={[styles.label, { color: secondaryText }]}>Reps</ThemedText>
                                    <TextInput
                                        style={[styles.input, { backgroundColor: backgroundColor, borderColor, color: textColor }]}
                                        placeholder="12"
                                        placeholderTextColor={placeholderColor}
                                        keyboardType="numeric"
                                        value={exercise.reps}
                                        onChangeText={(v) => updateExercise(exercise.id, 'reps', v)}
                                    />
                                </View>
                                <View style={styles.statInputGroup}>
                                    <ThemedText style={[styles.label, { color: secondaryText }]}>Weight</ThemedText>
                                    <TextInput
                                        style={[styles.input, { backgroundColor: backgroundColor, borderColor, color: textColor }]}
                                        placeholder="135"
                                        placeholderTextColor={placeholderColor}
                                        keyboardType="numeric"
                                        value={exercise.weight}
                                        onChangeText={(v) => updateExercise(exercise.id, 'weight', v)}
                                    />
                                </View>
                                <View style={styles.statInputGroup}>
                                    <ThemedText style={[styles.label, { color: secondaryText }]}>Unit</ThemedText>
                                    <View style={[styles.input, { backgroundColor: backgroundColor, borderColor, justifyContent: 'center' }]}>
                                        <ThemedText style={{ color: textColor }}>lbs</ThemedText>
                                        <Ionicons name="chevron-down" size={12} color={placeholderColor} style={{ position: 'absolute', right: 8 }} />
                                    </View>
                                </View>
                            </View>
                        </View>
                    ))}

                    {/* Notes Section */}
                    <View style={[styles.inputGroup, { marginTop: 24 }]}>
                        <ThemedText style={[styles.label, { color: secondaryText }]}>Notes</ThemedText>
                        <TextInput
                            style={[styles.textArea, { backgroundColor: cardColor, borderColor, color: textColor }]}
                            placeholder="How did the workout feel? Any PRs?"
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={3}
                            value={notes}
                            onChangeText={setNotes}
                        />
                    </View>

                    {/* Footer Actions */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={[styles.footerBtn, styles.cancelBtn, { borderColor }]} onPress={() => router.back()}>
                            <ThemedText style={[styles.cancelBtnText, { color: textColor }]}>Cancel</ThemedText>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.footerBtn, { backgroundColor: primaryColor }]} onPress={handleSave}>
                            <ThemedText style={styles.saveBtnText}>Log Workout</ThemedText>
                            <Ionicons name="checkmark-circle" size={16} color="#FFF" style={{ marginLeft: 6 }} />
                        </TouchableOpacity>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    modalCentered: {
        maxWidth: 600,
        width: '100%',
        height: '80%',
        alignSelf: 'center',
        marginTop: '5%',
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(150, 150, 150, 0.2)', // Subtle border for web modal
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 20,
        borderBottomWidth: 1,
        paddingTop: 20,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    scrollContentLarge: {
        paddingHorizontal: 32,
    },
    toggleContainer: {
        flexDirection: 'row',
        borderRadius: 8,
        padding: 4,
        marginBottom: 24,
        borderWidth: 1,
        marginTop: 20,
    },
    toggleButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderRadius: 6,
    },
    activeToggle: {
        borderWidth: 1,
    },
    toggleTextActive: {
        fontWeight: '600',
        fontSize: 13,
    },
    toggleTextInactive: {
        fontWeight: '600',
        fontSize: 13,
    },
    formRow: {
        flexDirection: 'row',
        marginBottom: 16,
    },
    inputGroup: {
        marginBottom: 8,
    },
    label: {
        fontSize: 13,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    input: {
        height: 44,
        borderRadius: 8,
        borderWidth: 1,
        paddingHorizontal: 12,
        fontSize: 14,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 16,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 6,
        gap: 4,
    },
    addButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    exerciseCard: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 16,
        marginBottom: 12,
    },
    exerciseCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    exerciseIndex: {
        fontSize: 12,
        fontWeight: '600',
    },
    statsRow: {
        flexDirection: 'row',
        gap: 12,
    },
    statInputGroup: {
        flex: 1,
    },
    textArea: {
        height: 80,
        borderRadius: 8,
        borderWidth: 1,
        padding: 12,
        fontSize: 14,
        textAlignVertical: 'top',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 12,
        marginTop: 32,
    },
    footerBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    cancelBtn: {
        backgroundColor: 'transparent',
        borderWidth: 1,
    },
    cancelBtnText: {
        fontWeight: 'bold',
    },
    saveBtnText: {
        color: '#FFF',
        fontWeight: 'bold',
    }
});
