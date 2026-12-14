import exerciseCatalog from '@/constants/exercise-catalog.json';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { supabase } from '@/services/client';
import { FitnessService } from '@/services/fitness.service';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

function getExerciseGifByName(name: string): string | undefined {
    if (!name) return undefined;
    const clean = name.replace(/\s*\(\d+x[^)]+\)/gi, '').trim().toLowerCase();
    let match = (exerciseCatalog as any[]).find((e) => {
        const catalogName = (e.name || '').toLowerCase();
        return catalogName === clean || clean.includes(catalogName) || catalogName.includes(clean);
    });

    if (!match) {
        const tokens = clean.split(/\s+/).filter((t) => t.length > 2);
        let bestScore = 0;
        let bestMatch: any = null;
        for (const e of (exerciseCatalog as any[])) {
            const catalogName = (e.name || '').toLowerCase();
            let score = 0;
            for (const token of tokens) {
                if (catalogName.includes(token)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                bestMatch = e;
            }
        }
        if (bestScore >= Math.min(2, tokens.length)) {
            match = bestMatch;
        }
    }

    return match?.gifUrl || match?.mediaUrl || match?.gif_url || match?.media_url;
}

interface ExerciseItem {
    id: string;
    name: string;
    sets: string;
    reps: string;
    weight: string;
}

export interface InitialWorkoutData {
    title?: string;
    exercises?: string[];
}

interface LogWorkoutModalProps {
    visible: boolean;
    onClose: () => void;
    onSaved?: () => void;
    initialWorkout?: InitialWorkoutData | null;
}

const INITIAL_EXERCISE: ExerciseItem = {
    id: '1',
    name: '',
    sets: '3',
    reps: '10',
    weight: '',
};

export function LogWorkoutModal({ visible, onClose, onSaved, initialWorkout }: LogWorkoutModalProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [title, setTitle] = useState('');
    const [duration, setDuration] = useState('45');
    const [calories, setCalories] = useState('300');
    const [notes, setNotes] = useState('');
    const [workoutType, setWorkoutType] = useState('Strength');
    const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
    const [exercises, setExercises] = useState<ExerciseItem[]>([INITIAL_EXERCISE]);
    const [saving, setSaving] = useState(false);

    const [previousWorkout, setPreviousWorkout] = useState({ visible: false, initialWorkout });
    if (previousWorkout.visible !== visible || previousWorkout.initialWorkout !== initialWorkout) {
        setPreviousWorkout({ visible, initialWorkout });
        if (visible && initialWorkout) {
            if (initialWorkout.title) {
                setTitle(initialWorkout.title);
            }
            if (initialWorkout.exercises && initialWorkout.exercises.length > 0) {
                setExercises(
                    initialWorkout.exercises.map((exName, idx) => {
                        const match = exName.match(/^(.*?)(?:\s*\((\d+)x(\d+)\))?$/);
                        const cleanName = match ? match[1].trim() : exName;
                        const setsVal = match && match[2] ? match[2] : '3';
                        const repsVal = match && match[3] ? match[3] : '10';
                        return {
                            id: `planned-${idx}`,
                            name: cleanName,
                            sets: setsVal,
                            reps: repsVal,
                            weight: '50',
                        };
                    })
                );
            }
        }
    }

    const handleAddExercise = () => {
        setExercises(prev => [
            ...prev,
            { id: Date.now().toString(), name: '', sets: '3', reps: '10', weight: '' }
        ]);
    };

    const updateExercise = (id: string, field: keyof ExerciseItem, val: string) => {
        setExercises(prev => prev.map(ex => ex.id === id ? { ...ex, [field]: val } : ex));
    };

    const removeExercise = (id: string) => {
        if (exercises.length > 1) {
            setExercises(prev => prev.filter(ex => ex.id !== id));
        }
    };

    const resetForm = () => {
        setTitle('');
        setDuration('45');
        setCalories('300');
        setNotes('');
        setWorkoutType('Strength');
        setUnit('kg');
        setExercises([INITIAL_EXERCISE]);
    };

    const handleSave = async () => {
        if (saving) return;
        setSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert("Authentication Required", "Please log in to save your workout.");
                return;
            }

            const validExercises = exercises.filter(e => e.name.trim().length > 0);
            if (validExercises.length === 0) {
                Alert.alert("No Exercises", "Please enter at least one exercise name.");
                return;
            }

            const workoutTitle = title.trim() || 'Workout Session';
            const durationMins = parseInt(duration) || 45;
            const caloriesBurned = parseFloat(calories) || 0;

            // 1. Start workout session via FitnessService
            const { session, error: sessionError } = await FitnessService.startSession(
                user.id,
                workoutTitle,
                notes,
                caloriesBurned,
                workoutType
            );

            if (sessionError) throw sessionError;

            // 2. Insert exercise logs & sets via FitnessService
            for (const ex of validExercises) {
                const { log, error: exLogError } = await FitnessService.logExercise(
                    session.id,
                    ex.name.trim()
                );

                if (exLogError || !log?.id) {
                    console.error('Error logging exercise:', exLogError);
                    continue;
                }

                const numSets = parseInt(ex.sets) || 3;
                const repsCount = parseInt(ex.reps) || 10;
                let weightVal = parseFloat(ex.weight) || 0;
                if (unit === 'lbs') {
                    weightVal = Math.round(weightVal * 0.453592 * 10) / 10; // convert lbs to kg
                }

                const setsToInsert = [];
                for (let s = 1; s <= numSets; s++) {
                    setsToInsert.push({
                        weight: weightVal,
                        reps: repsCount,
                    });
                }

                if (setsToInsert.length > 0) {
                    const { error: setsError } = await FitnessService.saveSets(log.id, setsToInsert);
                    if (setsError) {
                        console.error('Error saving sets:', setsError);
                    }
                }
            }

            await FitnessService.finishSession(session.id, `${durationMins} mins`);

            resetForm();
            onClose();
            if (onSaved) onSaved();
        } catch (err: any) {
            Alert.alert("Error", err.message || "Failed to log workout.");
        } finally {
            setSaving(false);
        }
    };

    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.sheetOverlay}
            >
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={[styles.sheetContent, { backgroundColor: cardColor, borderColor }]}>
                    {/* Drag Handle Indicator */}
                    <View style={styles.handleBar} />

                    {/* Header */}
                    <View style={styles.sheetHeader}>
                        <View>
                            <ThemedText style={styles.sheetTitle}>Log Workout</ThemedText>
                            <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                Record your completed workout session
                            </ThemedText>
                        </View>
                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={onClose}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <IconSymbol name="xmark" size={20} color={secondaryText} />
                        </TouchableOpacity>
                    </View>

                    {/* Scrollable Form Content */}
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollBody}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Workout Title */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>WORKOUT TITLE</ThemedText>
                            <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                <IconSymbol name="dumbbell.fill" size={16} color={secondaryText} />
                                <TextInput
                                    style={[styles.textInput, { color: textColor }]}
                                    placeholder="e.g. Chest & Triceps Power"
                                    placeholderTextColor={secondaryText}
                                    value={title}
                                    onChangeText={setTitle}
                                />
                            </View>
                        </View>

                        {/* Duration & Calories Row */}
                        <View style={styles.twoColumnRow}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <ThemedText style={styles.inputLabel}>DURATION (MIN)</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <IconSymbol name="timer" size={15} color={secondaryText} />
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="45"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="numeric"
                                        value={duration}
                                        onChangeText={setDuration}
                                    />
                                    <ThemedText style={styles.unitTag}>min</ThemedText>
                                </View>
                            </View>

                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <ThemedText style={styles.inputLabel}>CALORIES (EST)</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <IconSymbol name="flame.fill" size={15} color="#F04438" />
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="300"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="numeric"
                                        value={calories}
                                        onChangeText={setCalories}
                                    />
                                    <ThemedText style={styles.unitTag}>kcal</ThemedText>
                                </View>
                            </View>
                        </View>

                        {/* Workout Type & Unit Row */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>WORKOUT TYPE & UNIT</ThemedText>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                                    {['Strength', 'Hypertrophy', 'Cardio', 'HIIT', 'Mobility'].map((type) => (
                                        <TouchableOpacity
                                            key={type}
                                            style={{
                                                paddingHorizontal: 12,
                                                paddingVertical: 8,
                                                borderRadius: 8,
                                                backgroundColor: workoutType === type ? primaryColor : (isDark ? '#1C1C1E' : '#F2F4F7'),
                                                marginRight: 6
                                            }}
                                            onPress={() => setWorkoutType(type)}
                                        >
                                            <ThemedText style={{ fontSize: 12, fontWeight: '600', color: workoutType === type ? '#FFF' : textColor }}>
                                                {type}
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                                <TouchableOpacity
                                    style={{
                                        paddingHorizontal: 12,
                                        paddingVertical: 8,
                                        borderRadius: 8,
                                        backgroundColor: primaryColor + '20',
                                        borderColor: primaryColor,
                                        borderWidth: 1
                                    }}
                                    onPress={() => setUnit(prev => prev === 'kg' ? 'lbs' : 'kg')}
                                >
                                    <ThemedText style={{ fontSize: 12, fontWeight: '700', color: primaryColor }}>
                                        {unit.toUpperCase()}
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Exercises List Header */}
                        <View style={styles.exerciseSectionHeader}>
                            <ThemedText style={styles.exerciseSectionTitle}>EXERCISES ({unit})</ThemedText>
                            <TouchableOpacity
                                style={[styles.addExerciseBtn, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]}
                                onPress={handleAddExercise}
                            >
                                <IconSymbol name="plus.circle.fill" size={14} color={primaryColor} />
                                <ThemedText style={[styles.addExerciseBtnText, { color: primaryColor }]}>
                                    Add Exercise
                                </ThemedText>
                            </TouchableOpacity>
                        </View>

                        {/* Exercise Cards */}
                        {exercises.map((ex, index) => (
                            <View
                                key={ex.id}
                                style={[styles.exerciseCard, { backgroundColor: isDark ? '#171717' : '#F9FAFB', borderColor }]}
                            >
                                <View style={styles.exerciseCardHeader}>
                                    <ThemedText style={styles.exerciseIndexText}>
                                        EXERCISE #{index + 1}
                                    </ThemedText>
                                    {exercises.length > 1 && (
                                        <TouchableOpacity
                                            onPress={() => removeExercise(ex.id)}
                                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                        >
                                            <IconSymbol name="xmark" size={16} color="#F04438" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {(() => {
                                    const gifUrl = getExerciseGifByName(ex.name);
                                    return (
                                        <View style={styles.nameWithGifRow}>
                                            {gifUrl ? (
                                                <View style={styles.gifThumbWrapper}>
                                                    <ExerciseMedia
                                                        uri={gifUrl}
                                                        style={styles.gifThumb}
                                                        contentFit="cover"
                                                    />
                                                </View>
                                            ) : (
                                                <View style={[styles.gifThumbWrapper, { backgroundColor: primaryColor + '15', justifyContent: 'center', alignItems: 'center' }]}>
                                                    <IconSymbol name="dumbbell.fill" size={16} color={primaryColor} />
                                                </View>
                                            )}
                                            <TextInput
                                                style={[
                                                    styles.exerciseNameInput,
                                                    { backgroundColor: isDark ? '#262626' : '#FFFFFF', borderColor, color: textColor, flex: 1 }
                                                ]}
                                                placeholder="e.g. Bench Press"
                                                placeholderTextColor={secondaryText}
                                                value={ex.name}
                                                onChangeText={(v) => updateExercise(ex.id, 'name', v)}
                                            />
                                        </View>
                                    );
                                })()}

                                <View style={styles.exerciseStatsRow}>
                                    <View style={[styles.miniStatBox, { flex: 1 }]}>
                                        <ThemedText style={styles.miniStatLabel}>SETS</ThemedText>
                                        <TextInput
                                            style={[styles.miniStatInput, { backgroundColor: isDark ? '#262626' : '#FFFFFF', borderColor, color: textColor }]}
                                            placeholder="3"
                                            placeholderTextColor={secondaryText}
                                            keyboardType="numeric"
                                            value={ex.sets}
                                            onChangeText={(v) => updateExercise(ex.id, 'sets', v)}
                                        />
                                    </View>

                                    <View style={[styles.miniStatBox, { flex: 1 }]}>
                                        <ThemedText style={styles.miniStatLabel}>REPS</ThemedText>
                                        <TextInput
                                            style={[styles.miniStatInput, { backgroundColor: isDark ? '#262626' : '#FFFFFF', borderColor, color: textColor }]}
                                            placeholder="10"
                                            placeholderTextColor={secondaryText}
                                            keyboardType="numeric"
                                            value={ex.reps}
                                            onChangeText={(v) => updateExercise(ex.id, 'reps', v)}
                                        />
                                    </View>

                                    <View style={[styles.miniStatBox, { flex: 1.2 }]}>
                                        <ThemedText style={styles.miniStatLabel}>KG / LBS</ThemedText>
                                        <TextInput
                                            style={[styles.miniStatInput, { backgroundColor: isDark ? '#262626' : '#FFFFFF', borderColor, color: textColor }]}
                                            placeholder="60"
                                            placeholderTextColor={secondaryText}
                                            keyboardType="numeric"
                                            value={ex.weight}
                                            onChangeText={(v) => updateExercise(ex.id, 'weight', v)}
                                        />
                                    </View>
                                </View>
                            </View>
                        ))}

                        {/* Session Notes */}
                        <View style={[styles.inputGroup, { marginTop: 12 }]}>
                            <ThemedText style={styles.inputLabel}>SESSION NOTES</ThemedText>
                            <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, height: 60, alignItems: 'flex-start', paddingTop: 8 }]}>
                                <TextInput
                                    style={[styles.textInput, { color: textColor, flex: 1 }]}
                                    placeholder="e.g. Felt great, hit PR on 3rd set!"
                                    placeholderTextColor={secondaryText}
                                    multiline
                                    value={notes}
                                    onChangeText={setNotes}
                                />
                            </View>
                        </View>
                    </ScrollView>

                    {/* Save Button */}
                    <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: primaryColor }]}
                        onPress={handleSave}
                        disabled={saving}
                        activeOpacity={0.8}
                    >
                        {saving ? (
                            <ActivityIndicator color={activeBtnTextColor} />
                        ) : (
                            <ThemedText style={[styles.saveBtnText, { color: activeBtnTextColor }]}>
                                Save Workout Session
                            </ThemedText>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    sheetOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
    },
    sheetContent: {
        maxHeight: '88%',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 36 : 24,
        gap: 14,
    },
    handleBar: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(150, 150, 150, 0.4)',
        alignSelf: 'center',
        marginBottom: 4,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '900',
    },
    closeBtn: {
        padding: 4,
    },
    scrollBody: {
        gap: 14,
        paddingBottom: 10,
    },
    inputGroup: {
        gap: 6,
    },
    inputLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.5,
        opacity: 0.6,
    },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 14,
        height: 48,
        gap: 10,
    },
    textInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
    },
    unitTag: {
        fontSize: 11,
        fontWeight: '700',
        opacity: 0.5,
    },
    twoColumnRow: {
        flexDirection: 'row',
        gap: 10,
    },
    exerciseSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 6,
    },
    exerciseSectionTitle: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.8,
        opacity: 0.6,
    },
    addExerciseBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    addExerciseBtnText: {
        fontSize: 11,
        fontWeight: '800',
    },
    exerciseCard: {
        borderRadius: 16,
        padding: 14,
        borderWidth: 1,
        gap: 10,
    },
    exerciseCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    exerciseIndexText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
        opacity: 0.5,
    },
    nameWithGifRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    gifThumbWrapper: {
        width: 44,
        height: 44,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#00E67630',
        backgroundColor: '#121212',
    },
    gifThumb: {
        width: '100%',
        height: '100%',
    },
    exerciseNameInput: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        fontSize: 14,
        fontWeight: '700',
    },
    exerciseStatsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    miniStatBox: {
        gap: 4,
    },
    miniStatLabel: {
        fontSize: 9,
        fontWeight: '800',
        opacity: 0.5,
        textAlign: 'center',
    },
    miniStatInput: {
        borderWidth: 1,
        borderRadius: 10,
        height: 40,
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '800',
    },
    saveBtn: {
        height: 50,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    saveBtnText: {
        fontSize: 15,
        fontWeight: '800',
    },
});
