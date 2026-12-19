import { OFFICIAL_ROUTINE_TEMPLATES } from '@/constants/routine-templates';
import { getExerciseMediaByName } from '../exercise-catalog-lookup';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessTrackingService } from '@/services/fitness-tracking.service';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

import { dayExercises, PlannedWorkout, splitKey } from '@/utils/fitness-progress';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];


interface WeeklySplitProps {
    userId?: string;
    onLogWorkoutDay?: (dayData: PlannedWorkout) => void;
    onSelectExerciseDetail?: (exerciseName: string) => void;
}

export function WeeklySplit({ userId, onLogWorkoutDay, onSelectExerciseDetail }: WeeklySplitProps) {
    const rawDay = new Date().getDay();
    const todayIndex = rawDay === 0 ? 6 : rawDay - 1;

    const [activeDay, setActiveDay] = useState<number>(todayIndex);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [routineName, setRoutineName] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [loading, setLoading] = useState(true);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    const fetchSchedule = useCallback(async () => {
        setLoading(true);
        setFailed(false);
        try {
            // 1. Check if user selected an active saved routine split or starter template
            const activeRoutineId = (await AsyncStorage.getItem(splitKey(userId || ''))) || 'template-classic-7day';
            let routine: any = OFFICIAL_ROUTINE_TEMPLATES.find((t: any) => t.id === activeRoutineId);

            if (!routine && userId && !activeRoutineId.startsWith('template-')) {
                const { data } = await FitnessTrackingService.getRoutineDetails(activeRoutineId);
                if (data) routine = data;
            }

            if (!routine) throw new Error('Routine unavailable');
            setRoutineName(routine.name || null);
            const days = routine.structure?.days;
            const structured = Array.isArray(days) && days.length > 0;
            const configs = structured ? days : [{ name: routine.name, day_number: 1 }];
            setSchedule(configs.map((day: any, index: number) => {
                const exercises = routine.exercises ?? [];
                const rows = structured ? dayExercises(exercises, day) : exercises;
                const label = day.name || ('Day ' + (index + 1));
                return {
                    day_label: label,
                    day_letter: 'D' + (day.day_number ?? index + 1),
                    ex_label: label,
                    ex_icon: day.is_rest_day ? 'heart.fill' : 'dumbbell.fill',
                    restDay: Boolean(day.is_rest_day),
                    restNotes: day.rest_notes,
                    ex_objects: rows.map((row: any) => ({
                        name: row.exercise?.name || row.exercise_name || 'Exercise',
                        exerciseId: row.exercise_id,
                        rest: row.rest_seconds,
                        target_sets: row.target_sets || 3,
                        target_reps: row.target_reps || '10',
                        gif_url: row.exercise?.gif_url || row.exercise?.media_url || row.gif_url || row.media_url,
                        poster_url: row.exercise?.poster_url || row.poster_url,
                    })),
                };
            }));
        } catch {
            setFailed(true);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        const pendingLoad = setTimeout(() => {
            void fetchSchedule();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [fetchSchedule]);

    const safeActiveIndex = activeDay >= schedule.length ? 0 : activeDay;
    const currentDayData = schedule[safeActiveIndex];
    const isViewingToday = schedule.length === 7 && safeActiveIndex === todayIndex;
    const isRest = currentDayData?.restDay;
    const moves = currentDayData?.ex_objects ?? [];
    const plan: PlannedWorkout = {
        title: currentDayData?.ex_label || 'Workout',
        exercises: moves.map((move: any) => ({
            name: move.name, exerciseId: move.exerciseId, sets: Number(move.target_sets),
            reps: String(move.target_reps), rest: move.rest,
        })),
    };

    const activePillTextColor = isDark ? '#000000' : '#FFFFFF';

    if (failed) return (
        <TouchableOpacity accessibilityRole="button" onPress={fetchSchedule} style={{ paddingVertical: 16 }}>
            <ThemedText type="link">Could not load your routine. Retry</ThemedText>
            <ThemedText>Use Manage to select another routine.</ThemedText>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator color={primaryColor} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {routineName ? (
                <ThemedText style={styles.routineNameText} numberOfLines={1}>
                    {routineName}
                </ThemedText>
            ) : null}

            {/* Dynamic Day Strip (Only renders days actually present in routine schedule) */}
            <View style={styles.daysRow}>
                {schedule.map((dayData, index) => {
                    const isSelected = index === safeActiveIndex;
                    const isToday = schedule.length === 7 && index === todayIndex;
                    const dayIsRest = dayData.restDay;
                    const dayLetterTitle = dayData?.day_letter || DAY_LETTERS[index] || `D${index + 1}`;

                    return (
                        <TouchableOpacity
                            key={index}
                            activeOpacity={0.7}
                            style={[
                                styles.dayPill,
                                schedule.length >= 6 && { flex: 1, paddingHorizontal: 0 },
                                {
                                    backgroundColor: isSelected ? primaryColor : (isDark ? '#1C1C1E' : '#F2F4F7'),
                                    borderColor: isToday && !isSelected ? primaryColor : 'transparent',
                                }
                            ]}
                            onPress={() => setActiveDay(index)}
                        >
                            <ThemedText
                                style={[
                                    styles.dayLetter,
                                    { color: isSelected ? activePillTextColor : (isToday ? primaryColor : secondaryColor) }
                                ]}>
                                {dayLetterTitle}
                            </ThemedText>

                            <IconSymbol
                                name={dayData?.ex_icon as any || (dayIsRest ? 'heart.fill' : 'dumbbell.fill')}
                                size={12}
                                color={isSelected ? activePillTextColor : (dayIsRest ? '#12B76A' : secondaryColor)}
                            />

                            {isToday && (
                                <View
                                    style={[
                                        styles.todayIndicator,
                                        { backgroundColor: isSelected ? activePillTextColor : primaryColor }
                                    ]}
                                />
                            )}
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Inline Complete Routine Card (No Modal Needed!) */}
            {currentDayData && (
                <View style={[styles.inlineRoutineCard, { backgroundColor: isDark ? '#18181A' : '#F9FAFB', borderColor }]}>
                    {/* Header */}
                    <View style={styles.cardHeader}>
                        <View style={styles.headerTitleGroup}>
                            <View style={styles.badgeRow}>
                                <View style={[styles.dayBadge, { backgroundColor: isViewingToday ? '#12B76A20' : (isDark ? '#262626' : '#EAECF0') }]}>
                                    <ThemedText style={[styles.dayBadgeText, { color: isViewingToday ? '#12B76A' : secondaryColor }]}>
                                        {isViewingToday
                                            ? 'TODAY'
                                            : schedule.length === 7
                                                ? (DAYS[safeActiveIndex] || `Day ${safeActiveIndex + 1}`).toUpperCase()
                                                : (currentDayData.day_letter || `D${safeActiveIndex + 1}`).toUpperCase()}
                                    </ThemedText>
                                </View>
                            </View>
                            <ThemedText style={styles.routineTitle} numberOfLines={1}>
                                {currentDayData.ex_label}
                            </ThemedText>
                        </View>

                        <View style={[styles.routineIconBadge, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]}>
                            <IconSymbol
                                name={currentDayData.ex_icon as any || (isRest ? 'sparkles' : 'dumbbell.fill')}
                                size={18}
                                color={isRest ? '#12B76A' : primaryColor}
                            />
                        </View>
                    </View>

                    {/* Inline Exercises List with GIF Thumbnails & Clickable Details */}
                    <ScrollView
                        style={styles.exerciseScroll}
                        contentContainerStyle={styles.exerciseList}
                        nestedScrollEnabled
                        showsVerticalScrollIndicator
                    >
                        {(() => {
                            if (moves.length > 0 && !isRest) {
                                return moves.map((exItem: any, i: number) => {
                                    const catalogMedia = getExerciseMediaByName(exItem.name);
                                    const gif = exItem.gif_url || catalogMedia.gifUrl;
                                    const poster = exItem.poster_url || catalogMedia.posterUrl;
                                    return (
                                        <TouchableOpacity
                                            key={i}
                                            activeOpacity={0.7}
                                            style={[styles.exerciseCardItem, { backgroundColor: isDark ? '#222225' : '#FFFFFF', borderColor }]}
                                            onPress={() => onSelectExerciseDetail && onSelectExerciseDetail(exItem.name)}
                                        >
                                            {gif || poster ? (
                                                <View style={styles.thumbnailWrapper}>
                                                    <ExerciseMedia
                                                        uri={gif || poster}
                                                        posterUri={poster}
                                                        style={styles.thumbnail}
                                                        contentFit="cover"
                                                    />
                                                </View>
                                            ) : (
                                                <View style={[styles.thumbnailWrapper, { backgroundColor: primaryColor + '15', justifyContent: 'center', alignItems: 'center' }]}>
                                                    <IconSymbol name="dumbbell.fill" size={16} color={primaryColor} />
                                                </View>
                                            )}

                                            <View style={{ flex: 1 }}>
                                                <ThemedText style={styles.exerciseNameText}>{exItem.name}</ThemedText>
                                                <ThemedText style={[styles.exerciseSubText, { color: secondaryColor }]}>
                                                    {exItem.target_sets || 3} sets × {exItem.target_reps || '10'} reps
                                                </ThemedText>
                                            </View>

                                            <View style={[styles.infoBadge, { backgroundColor: primaryColor + '15' }]}>
                                                <ThemedText style={[styles.infoBadgeText, { color: primaryColor }]}>Info ➔</ThemedText>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                });
                            }

                            return (
                                <ThemedText style={{ fontSize: 13, opacity: 0.5, fontStyle: 'italic' }}>
                                    {isRest ? (currentDayData.restNotes || 'Rest & Recovery Day') : 'No specific exercises configured for this day.'}
                                </ThemedText>
                            );
                        })()}
                    </ScrollView>

                    {!isRest && (
                        <TouchableOpacity accessibilityRole="button"
                            style={[styles.logWorkoutBtn, { backgroundColor: primaryColor }]}
                            onPress={() => onLogWorkoutDay?.(plan)}>
                            <ThemedText style={[styles.logWorkoutBtnText, { color: activePillTextColor }]}>Log workout</ThemedText>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        gap: 12,
    },
    routineNameText: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    loadingContainer: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    daysRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
    },
    dayPill: {
        paddingHorizontal: 14,
        height: 50,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        borderWidth: 1.5,
        position: 'relative',
    },
    dayLetter: {
        fontSize: 12,
        fontWeight: '900',
    },
    todayIndicator: {
        position: 'absolute',
        bottom: 3,
        width: 4,
        height: 4,
        borderRadius: 2,
    },
    inlineRoutineCard: {
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        gap: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitleGroup: {
        flex: 1,
        gap: 4,
        marginRight: 10,
    },
    badgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dayBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    dayBadgeText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    routineTitle: {
        fontSize: 16,
        fontWeight: '900',
    },
    routineIconBadge: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    exerciseScroll: {
        maxHeight: 240,
    },
    exerciseList: {
        gap: 8,
        paddingVertical: 2,
    },
    exerciseItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    exerciseItemText: {
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
    },
    exerciseCardItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 8,
        borderRadius: 12,
        borderWidth: 1,
        gap: 10,
    },
    thumbnailWrapper: {
        width: 44,
        height: 44,
        borderRadius: 8,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#00E67630',
        backgroundColor: '#141414',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    exerciseNameText: {
        fontSize: 14,
        fontWeight: '700',
    },
    exerciseSubText: {
        fontSize: 12,
        marginTop: 2,
    },
    infoBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 10,
    },
    infoBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    logWorkoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 42,
        borderRadius: 12,
        gap: 8,
        marginTop: 2,
    },
    logWorkoutBtnText: {
        fontSize: 13,
        fontWeight: '800',
    },
});
