import { uuid } from 'expo';
import { splitKey } from '@/utils/fitness-progress';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import { ExerciseLibrary } from '../exercise-library/ExerciseLibrary';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Exercise, FitnessTrackingService, RoutineExercise } from '@/services/fitness-tracking.service';
import React, { useEffect, useState } from 'react';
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
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface DayConfig {
    id: string;
    day_number: number;
    name: string;
    is_rest_day: boolean;
    rest_notes?: string;
    exercises: Partial<RoutineExercise>[];
}

const DEFAULT_DAYS: DayConfig[] = [
    {
        id: 'day-1',
        day_number: 1,
        name: 'Push Day',
        is_rest_day: false,
        exercises: [],
    },
    {
        id: 'day-2',
        day_number: 2,
        name: 'Pull Day',
        is_rest_day: false,
        exercises: [],
    },
    {
        id: 'day-3',
        day_number: 3,
        name: 'Rest & Mobility',
        is_rest_day: true,
        rest_notes: 'Light cardio, foam rolling & stretching',
        exercises: [],
    },
];

interface RoutineBuilderProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    onSuccess?: () => void;
}

export function RoutineBuilder({ visible, onClose, userId, onSuccess }: RoutineBuilderProps) {
    const insets = useSafeAreaInsets();
    const isDark = useColorScheme() === 'dark';
    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const [routineName, setRoutineName] = useState('');
    const [days, setDays] = useState<DayConfig[]>(DEFAULT_DAYS);
    const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
    const [isAddingExercise, setIsAddingExercise] = useState(false);
    const pendingPlan = React.useRef<{signature: string; id: string} | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const DRAFT_STORAGE_KEY = `@gymsocial_routine_split_draft_${userId}`;

    // Active Day object
    const activeDay = days[activeDayIndex] || days[0];

    // Total exercise count across all workout days
    const totalExerciseCount = days.reduce((sum, d) => sum + (d.is_rest_day ? 0 : d.exercises.length), 0);

    const [draftState, setDraftState] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [retry, setRetry] = useState(0);
    // Wait for restoration before allowing edits or writes.
    useEffect(() => {
        let active = true;
        const loadDraft = async () => {
            try {
                const saved = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
                if (!active) return;
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (!Array.isArray(parsed.days) || !parsed.days.length || !parsed.days.every((day: DayConfig) => Array.isArray(day?.exercises))) throw new Error('Invalid draft');
                    setRoutineName(typeof parsed.routineName === 'string' ? parsed.routineName : '');
                    setDays(parsed.days);
                }
                setDraftState('ready');
            } catch {
                if (active) setDraftState('failed');
            }
        };
        if (visible) {
            loadDraft();
        }
        return () => { active = false; };
    }, [visible, retry, DRAFT_STORAGE_KEY]);

    const draft = JSON.stringify({ routineName, days });
    const hasDraft = draft !== JSON.stringify({ routineName: '', days: DEFAULT_DAYS });
    const lastWrite = React.useRef<Promise<void>>(Promise.resolve());
    const [writeFailed, setWriteFailed] = useState(false);
    // Serialize writes and wait for the last one before closing or clearing.
    useEffect(() => {
        if (!visible || draftState !== 'ready') return;
        lastWrite.current = lastWrite.current.then(() => hasDraft
            ? AsyncStorage.setItem(DRAFT_STORAGE_KEY, draft)
            : AsyncStorage.removeItem(DRAFT_STORAGE_KEY)
        ).then(() => setWriteFailed(false), () => setWriteFailed(true));
    }, [draftState, draft, hasDraft, visible, DRAFT_STORAGE_KEY]);

    const clearDraft = async () => {
        await lastWrite.current;
        await AsyncStorage.removeItem(DRAFT_STORAGE_KEY);
    };

    const handleDiscardDraft = async () => {
        try {
            await clearDraft();
            onClose();
        } catch {
            Alert.alert('Could not discard draft', 'Please try again.');
        }
    };

    const keepDraft = async () => {
        try {
            await lastWrite.current;
            await AsyncStorage.setItem(DRAFT_STORAGE_KEY, draft);
            onClose();
        } catch {
            Alert.alert('Could not save draft', 'Your edits are still open. Try again before closing.');
        }
    };

    const handleClose = () => {
        if (isSaving) return;
        if (hasDraft) {
            Alert.alert(
                'Routine Draft',
                'Do you want to keep your multi-day split draft for later or discard it?',
                [
                    {
                        text: 'Discard Draft',
                        style: 'destructive',
                        onPress: () => handleDiscardDraft(),
                    },
                    {
                        text: 'Keep Draft & Close',
                        onPress: keepDraft,
                    },
                ]
            );
        } else {
            handleDiscardDraft();
        }
    };

    // --- DAY MANAGEMENT HANDLERS ---
    const handleAddDay = () => {
        const nextNum = days.length + 1;
        const newDay: DayConfig = {
            id: `day-${Date.now()}`,
            day_number: nextNum,
            name: `Day ${nextNum}: Workout`,
            is_rest_day: false,
            exercises: [],
        };
        setDays((prev) => [...prev, newDay]);
        setActiveDayIndex(days.length);
    };

    const handleDeleteDay = (indexToDelete: number) => {
        if (days.length <= 1) {
            Alert.alert('Minimum 1 Day', 'A routine split must have at least one day.');
            return;
        }
        setDays((prev) => {
            const updated = prev.filter((_, i) => i !== indexToDelete);
            return updated.map((d, idx) => ({ ...d, day_number: idx + 1 }));
        });
        if (activeDayIndex >= days.length - 1) {
            setActiveDayIndex(Math.max(0, days.length - 2));
        }
    };

    const handleUpdateActiveDay = (updates: Partial<DayConfig>) => {
        setDays((prev) => {
            const newDays = [...prev];
            newDays[activeDayIndex] = { ...newDays[activeDayIndex], ...updates };
            return newDays;
        });
    };

    // --- EXERCISE MANAGEMENT FOR ACTIVE DAY ---
    const handleToggleExerciseInActiveDay = (ex: Exercise) => {
        setDays((prev) => {
            const newDays = [...prev];
            const currentDay = newDays[activeDayIndex];
            const exists = currentDay.exercises.some((e) => e.exercise_id === ex.id);

            let updatedExercises: Partial<RoutineExercise>[];
            if (exists) {
                updatedExercises = currentDay.exercises
                    .filter((e) => e.exercise_id !== ex.id)
                    .map((item, idx) => ({ ...item, order_index: idx }));
            } else {
                updatedExercises = [
                    ...currentDay.exercises,
                    {
                        exercise_id: ex.id,
                        exercise_name: ex.name,
                        exercise: ex,
                        order_index: currentDay.exercises.length,
                        target_sets: 3,
                        target_reps: '10',
                        target_weight_kg: 0,
                        rest_seconds: 60,
                    },
                ];
            }
            newDays[activeDayIndex] = { ...currentDay, exercises: updatedExercises };
            return newDays;
        });
    };

    const handleRemoveExerciseFromActiveDay = (exerciseIndex: number) => {
        setDays((prev) => {
            const newDays = [...prev];
            const currentDay = newDays[activeDayIndex];
            const updated = currentDay.exercises
                .filter((_, i) => i !== exerciseIndex)
                .map((item, idx) => ({ ...item, order_index: idx }));
            newDays[activeDayIndex] = { ...currentDay, exercises: updated };
            return newDays;
        });
    };

    const handleUpdateExerciseField = (exerciseIndex: number, field: string, value: any) => {
        setDays((prev) => {
            const newDays = [...prev];
            const currentDay = newDays[activeDayIndex];
            const updated = [...currentDay.exercises];
            updated[exerciseIndex] = { ...updated[exerciseIndex], [field]: value };
            newDays[activeDayIndex] = { ...currentDay, exercises: updated };
            return newDays;
        });
    };

    // --- SAVE ROUTINE SPLIT TO DATABASE ---
    const handleSaveRoutine = async () => {
        if (!routineName.trim()) {
            Alert.alert('Missing Name', 'Please enter a name for your routine split.');
            return;
        }

        if (totalExerciseCount === 0) {
            Alert.alert('No Exercises', 'Please add at least one exercise to your workout days.');
            return;
        }

        setIsSaving(true);

        try {
            // 1. Create main routine entry with day-wise structure JSONB
            const structureData = {
                days: days.map((d) => ({
                    id: d.id,
                    day_number: d.day_number,
                    name: d.name,
                    is_rest_day: d.is_rest_day,
                    rest_notes: d.rest_notes,
                    exercise_count: d.exercises.length,
                })),
            };

            const rows = days.flatMap((day, dayIdx) => day.is_rest_day ? [] : day.exercises.map((ex, index) => ({
                exercise_id: ex.exercise_id,
                exercise_name: ex.exercise?.name || ex.exercise_name,
                order_index: dayIdx * 100 + index,
                target_sets: Number(ex.target_sets),
                target_reps: String(ex.target_reps || '').trim(),
                target_weight_kg: ex.target_weight_kg ?? ex.weight_kg ?? 0,
                rest_seconds: ex.rest_seconds ?? 60,
                notes: 'Day ' + day.day_number + ': ' + day.name,
            })));
            if (rows.some(row => !Number.isInteger(row.target_sets) || row.target_sets < 1 || row.target_sets > 100 || !row.target_reps)) {
                Alert.alert('Check your exercises', 'Enter 1 to 100 sets and a rep target.');
                return;
            }
            const signature = JSON.stringify([userId, routineName, structureData, rows]);
            if (pendingPlan.current?.signature !== signature) pendingPlan.current = { signature, id: uuid.v4() };
            const { data, error } = await FitnessTrackingService.savePrivatePlan(
                pendingPlan.current.id,
                routineName,
                structureData,
                rows,
            );
            if (error || !data) {
                Alert.alert('Plan could not be saved', 'Your draft is still here. Try again.');
                return;
            }
            await AsyncStorage.setItem(splitKey(userId), data);
            pendingPlan.current = null;
            await clearDraft().catch(() => Alert.alert('Plan saved', 'The local draft could not be cleared.'));
            onClose();
            if (onSuccess) onSuccess();
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'An unexpected error occurred.');
        } finally {
            setIsSaving(false);
        }
    };

    if (draftState !== 'ready') return (
        <Modal visible={visible} onRequestClose={onClose}>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, backgroundColor: bgColor }}>
                {draftState === 'loading' ? <ActivityIndicator /> : <>
                    <ThemedText>Could not open your routine draft.</ThemedText>
                    <Pressable onPress={() => { setDraftState('loading'); setRetry(n => n + 1); }}>
                        <ThemedText type="link">Retry</ThemedText>
                    </Pressable>
                    <Pressable onPress={() => Alert.alert('Discard saved draft?', 'This removes the local draft.', [
                        { text: 'Cancel' }, { text: 'Discard', style: 'destructive', onPress: handleDiscardDraft },
                    ])}><ThemedText>Discard draft</ThemedText></Pressable>
                </>}
                <Pressable onPress={onClose}><ThemedText>Close</ThemedText></Pressable>
            </View>
        </Modal>
    );

    return (
        <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleClose}>
            <View style={[styles.container, { backgroundColor: bgColor, paddingTop: insets.top }]}>
                {/* Main Header */}
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <Pressable onPress={handleClose} disabled={isSaving} hitSlop={12}>
                        <ThemedText style={{ color: secondaryText, fontSize: 16 }}>Cancel</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.headerTitle}>Build Workout Split</ThemedText>
                    <Pressable
                        onPress={handleSaveRoutine}
                        disabled={isSaving}
                        hitSlop={12}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                    >
                        {isSaving ? (
                            <ActivityIndicator size="small" color={primaryColor} />
                        ) : (
                            <ThemedText style={{ color: primaryColor, fontSize: 16, fontWeight: '700' }}>Save</ThemedText>
                        )}
                    </Pressable>
                </View>

                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                <ScrollView
                    style={styles.content}
                    contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {writeFailed && <ThemedText style={{ color: '#F04438' }}>Draft could not be saved on this device.</ThemedText>}
                    {/* Routine Name Input */}
                    <View style={styles.inputSection}>
                        <ThemedText style={styles.label}>Split / Program Name</ThemedText>
                        <TextInput
                            style={[styles.nameInput, { backgroundColor: cardBg, borderColor, color: textColor }]}
                            placeholder="e.g. 5-Day Push Pull Legs Split"
                            placeholderTextColor={secondaryText}
                            value={routineName}
                            onChangeText={setRoutineName}
                            editable={!isSaving}
                        />
                    </View>

                    {/* Day Selector Tabs (Horizontal Scroll) */}
                    <View style={styles.daysTabSection}>
                        <View style={styles.daysTabHeader}>
                            <ThemedText style={styles.label}>Program Schedule ({days.length} Days)</ThemedText>
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysTabList}>
                            {days.map((d, index) => {
                                const isSelected = activeDayIndex === index;
                                return (
                                    <Pressable
                                        key={d.id}
                                        style={[
                                            styles.dayTabPill,
                                            {
                                                backgroundColor: isSelected ? primaryColor : cardBg,
                                                borderColor: isSelected ? primaryColor : borderColor,
                                            },
                                        ]}
                                        onPress={() => setActiveDayIndex(index)}
                                    >
                                        <IconSymbol
                                            name={d.is_rest_day ? 'heart.fill' : 'dumbbell.fill'}
                                            size={12}
                                            color={isSelected ? activeBtnTextColor : d.is_rest_day ? '#00E676' : secondaryText}
                                        />
                                        <ThemedText
                                            style={[
                                                styles.dayTabText,
                                                { color: isSelected ? activeBtnTextColor : textColor, fontWeight: isSelected ? '700' : '500' },
                                            ]}
                                        >
                                            Day {d.day_number}
                                        </ThemedText>
                                    </Pressable>
                                );
                            })}

                            <Pressable
                                style={[styles.dayTabPill, { backgroundColor: primaryColor + '18', borderColor: primaryColor }]}
                                onPress={handleAddDay}
                            >
                                <IconSymbol name="plus" size={12} color={primaryColor} />
                                <ThemedText style={[styles.dayTabText, { color: primaryColor, fontWeight: '700' }]}>
                                    Add Day
                                </ThemedText>
                            </Pressable>
                        </ScrollView>
                    </View>

                    {/* Active Day Configuration Card */}
                    <View style={[styles.activeDayCard, { backgroundColor: cardBg, borderColor }]}>
                        {/* Day Title & Type Row */}
                        <View style={styles.activeDayHeader}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.activeDaySubtitle}>Configuring Day {activeDay.day_number}</ThemedText>
                                <TextInput
                                    style={[styles.dayTitleInput, { color: textColor, borderColor }]}
                                    value={activeDay.name}
                                    onChangeText={(val) => handleUpdateActiveDay({ name: val })}
                                    placeholder="Day Name (e.g. Push Day)"
                                    placeholderTextColor={secondaryText}
                                />
                            </View>
                            {days.length > 1 && (
                                <Pressable
                                    onPress={() => handleDeleteDay(activeDayIndex)}
                                    hitSlop={8}
                                    style={styles.deleteDayBtn}
                                >
                                    <IconSymbol name="trash.fill" size={16} color="#F04438" />
                                </Pressable>
                            )}
                        </View>

                        {/* Workout vs Rest Day Switcher */}
                        <View style={styles.dayTypeToggleRow}>
                            <Pressable
                                style={[
                                    styles.typeToggleBtn,
                                    !activeDay.is_rest_day && { backgroundColor: primaryColor, borderColor: primaryColor },
                                    activeDay.is_rest_day && { backgroundColor: bgColor, borderColor },
                                ]}
                                onPress={() => handleUpdateActiveDay({ is_rest_day: false })}
                            >
                                <IconSymbol
                                    name="dumbbell.fill"
                                    size={13}
                                    color={!activeDay.is_rest_day ? activeBtnTextColor : secondaryText}
                                />
                                <ThemedText
                                    style={[
                                        styles.typeToggleText,
                                        { color: !activeDay.is_rest_day ? activeBtnTextColor : secondaryText, fontWeight: !activeDay.is_rest_day ? '700' : '500' },
                                    ]}
                                >
                                    Workout Day
                                </ThemedText>
                            </Pressable>

                            <Pressable
                                style={[
                                    styles.typeToggleBtn,
                                    activeDay.is_rest_day && { backgroundColor: '#00E676', borderColor: '#00E676' },
                                    !activeDay.is_rest_day && { backgroundColor: bgColor, borderColor },
                                ]}
                                onPress={() => handleUpdateActiveDay({ is_rest_day: true })}
                            >
                                <IconSymbol
                                    name="heart.fill"
                                    size={13}
                                    color={activeDay.is_rest_day ? '#000000' : secondaryText}
                                />
                                <ThemedText
                                    style={[
                                        styles.typeToggleText,
                                        { color: activeDay.is_rest_day ? '#000000' : secondaryText, fontWeight: activeDay.is_rest_day ? '700' : '500' },
                                    ]}
                                >
                                    Rest & Recovery
                                </ThemedText>
                            </Pressable>
                        </View>

                        {/* REST DAY CONFIGURATION */}
                        {activeDay.is_rest_day ? (
                            <View style={styles.restDaySection}>
                                <IconSymbol name="heart.fill" size={32} color="#00E676" />
                                <ThemedText style={[styles.restDayTitle, { color: textColor }]}>Rest & Recovery Day</ThemedText>
                                <ThemedText style={[styles.restDaySub, { color: secondaryText }]}>
                                    Recovery is when muscles rebuild and grow. Add optional notes below.
                                </ThemedText>
                                <TextInput
                                    style={[styles.restNotesInput, { color: textColor, borderColor, backgroundColor: bgColor }]}
                                    placeholder="e.g. 30 min light walk, foam rolling, 3L water"
                                    placeholderTextColor={secondaryText}
                                    multiline
                                    value={activeDay.rest_notes || ''}
                                    onChangeText={(val) => handleUpdateActiveDay({ rest_notes: val })}
                                />
                            </View>
                        ) : (
                            /* WORKOUT DAY CONFIGURATION */
                            <View style={styles.workoutDaySection}>
                                <View style={styles.exerciseSectionHeader}>
                                    <ThemedText style={styles.exerciseSectionTitle}>
                                        Exercises ({activeDay.exercises.length})
                                    </ThemedText>
                                    <Pressable
                                        style={[styles.addExerciseBtn, { backgroundColor: primaryColor }]}
                                        onPress={() => setIsAddingExercise(true)}
                                    >
                                        <IconSymbol name="plus" size={13} color={activeBtnTextColor} />
                                        <ThemedText style={[styles.addExerciseBtnText, { color: activeBtnTextColor }]}>Add Exercises</ThemedText>
                                    </Pressable>
                                </View>

                                {activeDay.exercises.length === 0 ? (
                                    <View style={[styles.emptyExercisesCard, { borderColor }]}>
                                        <IconSymbol name="dumbbell.fill" size={28} color={secondaryText} />
                                        <ThemedText style={[styles.emptyTitle, { color: textColor }]}>No Exercises on Day {activeDay.day_number}</ThemedText>
                                        <ThemedText style={[styles.emptySub, { color: secondaryText }]}>
                                            Tap &quot;+ Add Exercises&quot; to browse movements with GIFs and target sets.
                                        </ThemedText>
                                    </View>
                                ) : (
                                    activeDay.exercises.map((item, index) => (
                                        <View key={`${item.exercise_id || index}-${index}`} style={[styles.exerciseItem, { backgroundColor: bgColor, borderColor }]}>
                                            <View style={styles.exerciseInfo}>
                                                {(item.exercise?.gif_url || item.exercise?.media_url) ? (
                                                    <View style={styles.thumbnailWrapper}>
                                                        <ExerciseMedia
                                                            uri={item.exercise?.gif_url || item.exercise?.media_url}
                                                            posterUri={item.exercise?.poster_url}
                                                            style={styles.thumbnail}
                                                            contentFit="cover"
                                                        />
                                                    </View>
                                                ) : null}
                                                <View style={{ flex: 1 }}>
                                                    <ThemedText style={styles.exerciseName} numberOfLines={1}>
                                                        {item.exercise?.name || item.exercise_name || `Exercise ${index + 1}`}
                                                    </ThemedText>
                                                    <ThemedText style={[styles.exerciseSub, { color: secondaryText }]}>
                                                        {item.exercise?.target_muscle || item.exercise?.category || 'Exercise'} • {item.exercise?.equipment || 'Bodyweight'}
                                                    </ThemedText>
                                                </View>
                                                <Pressable onPress={() => handleRemoveExerciseFromActiveDay(index)} hitSlop={8} style={styles.deleteBtn}>
                                                    <IconSymbol name="trash.fill" size={16} color="#F04438" />
                                                </Pressable>
                                            </View>

                                            <View style={styles.exerciseSettings}>
                                                <View style={styles.settingBox}>
                                                    <ThemedText style={styles.settingLabel}>Sets</ThemedText>
                                                    <TextInput
                                                        style={[styles.settingInput, { color: textColor, borderColor }]}
                                                        keyboardType="numeric"
                                                        placeholder="3"
                                                        placeholderTextColor={secondaryText}
                                                        value={item.target_sets === 0 ? '' : String(item.target_sets ?? 3)}
                                                        onChangeText={(val) => handleUpdateExerciseField(index, 'target_sets', val === '' ? 0 : (parseInt(val, 10) || 0))}
                                                    />
                                                </View>
                                                <View style={styles.settingBox}>
                                                    <ThemedText style={styles.settingLabel}>Reps</ThemedText>
                                                    <TextInput
                                                        style={[styles.settingInput, { color: textColor, borderColor }]}
                                                        placeholder="10"
                                                        placeholderTextColor={secondaryText}
                                                        value={item.target_reps ?? '10'}
                                                        onChangeText={(val) => handleUpdateExerciseField(index, 'target_reps', val)}
                                                    />
                                                </View>
                                                <View style={styles.settingBox}>
                                                    <ThemedText style={styles.settingLabel}>Weight (kg)</ThemedText>
                                                    <TextInput
                                                        style={[styles.settingInput, { color: textColor, borderColor }]}
                                                        keyboardType="numeric"
                                                        placeholder="0"
                                                        placeholderTextColor={secondaryText}
                                                        value={item.target_weight_kg ? String(item.target_weight_kg) : ''}
                                                        onChangeText={(val) => handleUpdateExerciseField(index, 'target_weight_kg', parseFloat(val) || 0)}
                                                    />
                                                </View>
                                            </View>
                                        </View>
                                    ))
                                )}
                            </View>
                        )}
                    </View>
                </ScrollView>
                </KeyboardAvoidingView>

                {/* Add Exercise Modal (Filtered for Active Day) */}
                <Modal visible={isAddingExercise} animationType="slide" onRequestClose={() => setIsAddingExercise(false)}>
                    <View style={[styles.container, { backgroundColor: bgColor, paddingTop: insets.top }]}>
                        {/* Sub Header */}
                        <View style={[styles.header, { borderBottomColor: borderColor }]}>
                            <Pressable onPress={() => setIsAddingExercise(false)} hitSlop={12}>
                                <ThemedText style={{ color: secondaryText, fontSize: 16 }}>Cancel</ThemedText>
                            </Pressable>
                            <ThemedText style={styles.headerTitle}>Select Exercises for Day {activeDay.day_number}</ThemedText>
                            <Pressable
                                style={{ backgroundColor: primaryColor, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 }}
                                onPress={() => setIsAddingExercise(false)}
                            >
                                <ThemedText style={{ color: activeBtnTextColor, fontSize: 14, fontWeight: '700' }}>
                                    Done ({activeDay.exercises.length})
                                </ThemedText>
                            </Pressable>
                        </View>

                        <ExerciseLibrary
                            selectionMode={true}
                            selectedExerciseIds={activeDay.exercises.map((e) => e.exercise_id).filter((id): id is string => Boolean(id))}
                            onSelectExercise={(ex: Exercise) => handleToggleExerciseInActiveDay(ex)}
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
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    inputSection: {
        marginBottom: 16,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        color: '#888',
        marginBottom: 6,
        textTransform: 'uppercase',
    },
    nameInput: {
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 14,
        fontSize: 15,
        fontWeight: '600',
    },
    daysTabSection: {
        marginBottom: 16,
    },
    daysTabHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    daysTabList: {
        gap: 8,
        paddingVertical: 4,
    },
    dayTabPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
    },
    dayTabText: {
        fontSize: 13,
    },
    activeDayCard: {
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
    },
    activeDayHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        gap: 10,
    },
    activeDaySubtitle: {
        fontSize: 11,
        color: '#888',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    dayTitleInput: {
        fontSize: 17,
        fontWeight: '700',
        paddingVertical: 4,
    },
    deleteDayBtn: {
        padding: 6,
    },
    dayTypeToggleRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    typeToggleBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
    },
    typeToggleText: {
        fontSize: 13,
    },
    restDaySection: {
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    restDayTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    restDaySub: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    restNotesInput: {
        width: '100%',
        height: 60,
        borderRadius: 10,
        borderWidth: 1,
        padding: 10,
        fontSize: 13,
        marginTop: 8,
    },
    workoutDaySection: {
        gap: 12,
    },
    exerciseSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    exerciseSectionTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    addExerciseBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    addExerciseBtnText: {
        fontSize: 12,
        fontWeight: '700',
    },
    emptyExercisesCard: {
        borderRadius: 12,
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: '700',
        marginTop: 8,
    },
    emptySub: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 4,
    },
    exerciseItem: {
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
    },
    exerciseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    thumbnailWrapper: {
        width: 44,
        height: 44,
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#00E67630',
        backgroundColor: '#141414',
        marginRight: 10,
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    exerciseName: {
        fontSize: 15,
        fontWeight: '700',
    },
    exerciseSub: {
        fontSize: 12,
        marginTop: 2,
    },
    deleteBtn: {
        padding: 4,
    },
    exerciseSettings: {
        flexDirection: 'row',
        gap: 10,
    },
    settingBox: {
        flex: 1,
    },
    settingLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#888',
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    settingInput: {
        height: 38,
        borderRadius: 8,
        borderWidth: 1,
        paddingHorizontal: 10,
        fontSize: 14,
        fontWeight: '600',
        textAlign: 'center',
    },
});
