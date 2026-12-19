import type { PlannedWorkout } from '@/utils/fitness-progress';
import { getExerciseMediaByName } from '../exercise-catalog-lookup';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { durationOnlyTypes, repeatedSets, useWorkoutSave } from '@/hooks/use-workout-save';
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

interface ExerciseItem {
    extra?: { reps: string; weight: string }[];
    target?: string;
    exerciseId?: string;
    id: string;
    name: string;
    sets: string;
    reps: string;
    weight: string;
}

export type InitialWorkoutData = PlannedWorkout;

interface LogWorkoutModalProps {
    visible: boolean;
    onClose: () => void;
    onSaved?: () => void;
    initialWorkout?: InitialWorkoutData | null;
}

const INITIAL_EXERCISE: ExerciseItem = {
    id: '1',
    name: '',
    sets: '',
    reps: '',
    weight: '',
};

export function LogWorkoutModal({ visible, onClose, onSaved, initialWorkout }: LogWorkoutModalProps) {
    const { user } = useAuth();
    const saveWorkout = useWorkoutSave();
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [title, setTitle] = useState(initialWorkout?.title ?? '');
    const [duration, setDuration] = useState('');
    const [calories, setCalories] = useState('');
    const [notes, setNotes] = useState('');
    const [workoutType, setWorkoutType] = useState('Strength');
    const timed = durationOnlyTypes.includes(workoutType);
    const bodyweight = workoutType === 'Bodyweight';
    const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
    const [exercises, setExercises] = useState<ExerciseItem[]>(() =>
        initialWorkout?.exercises.length ? initialWorkout.exercises.map((move, idx) => ({
            id: 'planned-' + idx, name: move.name, exerciseId: move.exerciseId,
            sets: String(move.sets), reps: /^\d+$/.test(move.reps) ? move.reps : '',
            target: move.reps, weight: '',
        })) : [INITIAL_EXERCISE]);
    const [saving, setSaving] = useState(false);

    const changeExtra = (id: string, extra: ExerciseItem['extra']) =>
        setExercises(rows => rows.map(row => row.id === id ? { ...row, extra } : row));

    const handleAddExercise = () => {
        setExercises(prev => [
            ...prev,
            { id: Date.now().toString(), name: '', sets: '', reps: '', weight: '' }
        ]);
    };

    const updateExercise = (id: string, field: keyof ExerciseItem, val: string) => {
        setExercises(prev => prev.map(ex => ex.id === id ? { ...ex, exerciseId: field === 'name' ? undefined : ex.exerciseId, [field]: val } : ex));
    };

    const removeExercise = (id: string) => {
        if (exercises.length > 1) {
            setExercises(prev => prev.filter(ex => ex.id !== id));
        }
    };

    const requestClose = () => {
        const edited = title !== (initialWorkout?.title ?? '') || duration || calories || notes ||
            workoutType !== 'Strength' || exercises.length !== (initialWorkout?.exercises.length || 1) ||
            exercises.some((row, i) => {
                const original = initialWorkout?.exercises[i];
                return row.weight || row.extra?.length || row.name !== (original?.name ?? '') ||
                    row.sets !== (original ? String(original.sets) : '') ||
                    row.reps !== (original && /^\d+$/.test(original.reps) ? original.reps : '');
            });
        if (!edited) return onClose();
        Alert.alert('Discard workout?', 'Your unsaved entries will be lost.', [
            { text: 'Keep editing', style: 'cancel' },
            { text: 'Discard', style: 'destructive', onPress: onClose },
        ]);
    };

    const handleSave = async () => {
        if (saving) return;
        setSaving(true);
        try {
            if (!user) {
                Alert.alert("Authentication Required", "Please log in to save your workout.");
                return;
            }

            const validExercises = exercises.filter(e => e.name.trim().length > 0);
            if (!timed && validExercises.length === 0) {
                Alert.alert("No Exercises", "Please enter at least one exercise name.");
                return;
            }

            if (!timed && validExercises.length !== exercises.length) throw new Error('Name or remove each unused exercise.');
            if (!timed && !bodyweight && validExercises.some(ex => !ex.weight.trim())) throw new Error('Enter a weight for each exercise. Use 0 for bodyweight.');
            const workoutTitle = title.trim() || (timed ? workoutType : 'Workout Session');
            const durationMins = Number(duration);
            if (!Number.isInteger(durationMins) || durationMins < 1 || durationMins > 1440) {
                throw new Error('Enter the workout duration in minutes (1 to 1440).');
            }
            if (!Number.isFinite(Number(calories)) || Number(calories) < 0) throw new Error('Check estimated calories.');
            if (!timed && validExercises.some(ex => !ex.sets.trim() || !ex.reps.trim())) throw new Error('Enter completed sets and reps for each exercise.');
            const caloriesBurned = parseFloat(calories) || 0;

            const saved = await saveWorkout(user.id, {
                title: workoutTitle, minutes: durationMins, calories: caloriesBurned,
                notes, type: workoutType, durationMode: 'manual',
                exercises: timed ? [] : validExercises.map(ex => ({
                    name: ex.name.trim(), exerciseId: ex.exerciseId, sets: repeatedSets(bodyweight ? {
                        ...ex, weight: '0', extra: ex.extra?.map(set => ({ ...set, weight: '0' })),
                    } : ex, unit),
                })),
            });
            if (!saved) return;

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
            onRequestClose={saving ? undefined : requestClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.sheetOverlay}
            >
                <Pressable style={styles.backdrop} onPress={saving ? undefined : requestClose} />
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
                            onPress={saving ? undefined : requestClose}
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
                                        placeholder="Optional"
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
                            <ThemedText style={styles.inputLabel}>WORKOUT TYPE</ThemedText>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
                                    {['Strength', 'Hypertrophy', 'Bodyweight', ...durationOnlyTypes].map((type) => (
                                        <TouchableOpacity
                                            key={type}
                                            style={{
                                                paddingHorizontal: 12,
                                                paddingVertical: 8,
                                                borderRadius: 8,
                                                backgroundColor: workoutType === type ? primaryColor : (isDark ? '#1C1C1E' : '#F2F4F7'),
                                                marginRight: 6
                                            }}
                                            onPress={() => {
                                                if (durationOnlyTypes.includes(type) &&
                                                    !timed && exercises.some(row => row.name.trim() || row.weight || row.reps || row.extra?.length)) {
                                                    Alert.alert('Save duration only?', 'Your exercises will stay in this draft but will be excluded when you save.', [
                                                        { text: 'Cancel', style: 'cancel' },
                                                        { text: 'Continue', onPress: () => setWorkoutType(type) },
                                                    ]);
                                                } else setWorkoutType(type);
                                            }}
                                        >
                                            <ThemedText style={{ fontSize: 12, fontWeight: '600', color: workoutType === type ? activeBtnTextColor : textColor }}>
                                                {type}
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                                {!timed && !bodyweight && <TouchableOpacity
                                    style={{
                                        paddingHorizontal: 12,
                                        paddingVertical: 8,
                                        borderRadius: 8,
                                        backgroundColor: primaryColor + '20',
                                        borderColor: primaryColor,
                                        borderWidth: 1
                                    }}
                                    onPress={() => {
                                        const factor = unit === 'kg' ? 2.20462262 : 1 / 2.20462262;
                                        const convert = (value: string) => value.trim() && Number.isFinite(Number(value))
                                            ? String(Math.round(Number(value) * factor * 100) / 100) : value;
                                        setExercises(rows => rows.map(row => ({
                                            ...row, weight: convert(row.weight),
                                            extra: row.extra?.map(set => ({ ...set, weight: convert(set.weight) })),
                                        })));
                                        setUnit(unit === 'kg' ? 'lbs' : 'kg');
                                    }}
                                >
                                    <ThemedText style={{ fontSize: 12, fontWeight: '700', color: primaryColor }}>
                                        {unit.toUpperCase()}
                                    </ThemedText>
                                </TouchableOpacity>}
                            </View>
                        </View>

                        {timed ? <ThemedText style={{ color: secondaryText, marginVertical: 12 }}>
                            Only duration and session details will be saved. Switch back to Strength to include exercises.
                        </ThemedText> : <>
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
                                    const { gifUrl, posterUrl } = getExerciseMediaByName(ex.name);
                                    const thumbUri = gifUrl || posterUrl;
                                    return (
                                        <View style={styles.nameWithGifRow}>
                                            {thumbUri ? (
                                                <View style={styles.gifThumbWrapper}>
                                                    <ExerciseMedia
                                                        uri={thumbUri}
                                                        posterUri={posterUrl}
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
                                            placeholder={ex.target || "Reps"}
                                            placeholderTextColor={secondaryText}
                                            keyboardType="numeric"
                                            value={ex.reps}
                                            onChangeText={(v) => updateExercise(ex.id, 'reps', v)}
                                        />
                                    </View>

                                    {!bodyweight && <View style={[styles.miniStatBox, { flex: 1.2 }]}>
                                        <ThemedText style={styles.miniStatLabel}>{unit.toUpperCase()}</ThemedText>
                                        <TextInput
                                            style={[styles.miniStatInput, { backgroundColor: isDark ? '#262626' : '#FFFFFF', borderColor, color: textColor }]}
                                            placeholder="0"
                                            placeholderTextColor={secondaryText}
                                            keyboardType="numeric"
                                            value={ex.weight}
                                            onChangeText={(v) => updateExercise(ex.id, 'weight', v)}
                                        />
                                    </View>}
                                </View>
                                {ex.extra?.map((set, i) => (
                                    <View key={i} style={[styles.exerciseStatsRow, { alignItems: 'center' }]}>
                                        <ThemedText>Set {Number(ex.sets || 0) + i + 1}</ThemedText>
                                        {(['reps', 'weight'] as const).filter(field => !bodyweight || field !== 'weight').map(field => (
                                            <TextInput key={field} keyboardType="numeric" value={set[field]}
                                                accessibilityLabel={field === 'reps' ? 'Reps' : 'Weight in ' + unit}
                                                placeholder={field === 'reps' ? 'Reps' : unit}
                                                placeholderTextColor={secondaryText}
                                                style={[styles.miniStatInput, { flex: 1, borderColor, color: textColor }]}
                                                onChangeText={v => changeExtra(ex.id, ex.extra?.map((item, j) =>
                                                    i === j ? { ...item, [field]: v } : item))} />
                                        ))}
                                        <Pressable accessibilityLabel="Remove set" hitSlop={10}
                                            onPress={() => changeExtra(ex.id, ex.extra?.filter((_, j) => i !== j))}>
                                            <IconSymbol name="xmark" size={16} color="#F04438" />
                                        </Pressable>
                                    </View>
                                ))}
                                <Pressable accessibilityRole="button" style={{ paddingVertical: 10 }} onPress={() => {
                                    const count = Number(ex.sets || 1);
                                    if (!Number.isInteger(count) || count < 1 || count + (ex.extra?.length ?? 0) >= 1000) {
                                        Alert.alert('Check the number of sets.');
                                        return;
                                    }
                                    if (!ex.sets) updateExercise(ex.id, 'sets', '1');
                                    const last = ex.extra?.[ex.extra.length - 1] ?? ex;
                                    changeExtra(ex.id, [...(ex.extra ?? []), { reps: last.reps, weight: last.weight }]);
                                }}>
                                    <ThemedText type="link">+ Add individual set</ThemedText>
                                </Pressable>
                            </View>
                        ))}

                        </>}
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
