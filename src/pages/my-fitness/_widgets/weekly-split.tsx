import exerciseCatalog from '@/constants/exercise-catalog.json';
import { OFFICIAL_ROUTINE_TEMPLATES } from '@/constants/routine-templates';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessTrackingService } from '@/services/fitness-tracking.service';
import { FitnessService } from '@/services/fitness.service';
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

export const ACTIVE_SPLIT_STORAGE_KEY = '@gymsocial_active_split_routine';

function findCatalogExerciseByName(name: string): any | undefined {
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

    return match;
}

function getExerciseMediaByName(name: string): { gifUrl?: string; posterUrl?: string } {
    const match = findCatalogExerciseByName(name);
    if (!match) return {};
    return {
        gifUrl: match.gifUrl || match.mediaUrl || match.gif_url || match.media_url,
        posterUrl: match.posterUrl || match.mediaUrl,
    };
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const DEFAULT_SCHEDULE = [
    { day_index: 0, ex_label: 'Chest & Tri', ex_icon: 'dumbbell.fill', ex_details: ['Bench Press (4x8)', 'Incline DB Press (3x10)', 'Tricep Pushdown (3x12)'] },
    { day_index: 1, ex_label: 'Back & Bi', ex_icon: 'figure.run', ex_details: ['Deadlift (4x6)', 'Pull-Ups (3xMax)', 'Barbell Curl (3x10)'] },
    { day_index: 2, ex_label: 'Rest & Mobility', ex_icon: 'heart.fill', ex_details: ['Light Cardio 30m', 'Full Body Mobility & Stretching'] },
    { day_index: 3, ex_label: 'Legs & Core', ex_icon: 'bolt.fill', ex_details: ['Barbell Squats (4x8)', 'Romanian Deadlift (3x10)', 'Plank (3x60s)'] },
    { day_index: 4, ex_label: 'Shoulders & Traps', ex_icon: 'flame.fill', ex_details: ['Overhead Press (4x8)', 'Lateral Raise (4x15)', 'Face Pull (3x12)'] },
    { day_index: 5, ex_label: 'Upper Power', ex_icon: 'dumbbell.fill', ex_details: ['Incline Bench (3x8)', 'Chest Supported Row (3x10)', 'Dips (3x12)'] },
    { day_index: 6, ex_label: 'Full Recovery', ex_icon: 'sparkles', ex_details: ['Full Rest Day', 'Hydration & Nutrition Focus'] }
];

interface WeeklySplitProps {
    userId?: string;
    onLogWorkoutDay?: (dayData: { title: string; exercises: string[] }) => void;
    onSelectExerciseDetail?: (exerciseName: string) => void;
}

export function WeeklySplit({ userId, onLogWorkoutDay, onSelectExerciseDetail }: WeeklySplitProps) {
    const rawDay = new Date().getDay();
    const todayIndex = rawDay === 0 ? 6 : rawDay - 1;

    const [activeDay, setActiveDay] = useState<number>(todayIndex);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [routineName, setRoutineName] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    const fetchSchedule = useCallback(async () => {
        setLoading(true);
        try {
            // 1. Check if user selected an active saved routine split or starter template
            const activeRoutineId = (await AsyncStorage.getItem(ACTIVE_SPLIT_STORAGE_KEY)) || 'template-classic-7day';
            let routine: any = OFFICIAL_ROUTINE_TEMPLATES.find((t: any) => t.id === activeRoutineId);

            if (!routine && userId && !activeRoutineId.startsWith('template-')) {
                const { data } = await FitnessTrackingService.getRoutineDetails(activeRoutineId);
                if (data) routine = data;
            }

            if (routine) {
                setRoutineName(routine.name || null);
                const hasDays = routine.structure?.days && routine.structure.days.length > 0;
                if (hasDays) {
                    const mappedDays = routine.structure.days.map((dayConfig: any, idx: number) => {
                        let exercisesForDay = (routine.exercises || []).filter((re: any) => {
                            return re.notes?.includes(`Day ${dayConfig.day_number}`) || (dayConfig.name && re.notes?.includes(dayConfig.name));
                        });

                        // Fallback for template exercise objects
                        if (exercisesForDay.length === 0 && dayConfig.exercises && dayConfig.exercises.length > 0) {
                            exercisesForDay = dayConfig.exercises;
                        }

                        const detailsList = exercisesForDay.length > 0 ? exercisesForDay : [];
                        const formattedDetails = detailsList.map((re: any) => {
                            const name = re.exercise?.name || re.exercise_name || 'Exercise';
                            return `${name} (${re.target_sets || 3}x${re.target_reps || '10'})`;
                        });
                        const exObjects = detailsList.map((re: any) => {
                            const exName = re.exercise?.name || re.exercise_name || 'Exercise';
                            const catalogMedia = getExerciseMediaByName(exName);
                            const resolvedGif =
                                re.exercise?.gif_url ||
                                re.exercise?.media_url ||
                                re.gif_url ||
                                re.media_url ||
                                catalogMedia.gifUrl;
                            const resolvedPoster =
                                re.exercise?.poster_url ||
                                re.poster_url ||
                                catalogMedia.posterUrl;
                            return {
                                name: exName,
                                target_sets: re.target_sets || 3,
                                target_reps: re.target_reps || '10',
                                gif_url: resolvedGif,
                                poster_url: resolvedPoster,
                            };
                        });

                        return {
                            day_index: idx,
                            day_label: dayConfig.name || `Day ${dayConfig.day_number}`,
                            day_letter: `D${dayConfig.day_number}`,
                            ex_label: dayConfig.name,
                            ex_icon: dayConfig.is_rest_day ? 'heart.fill' : 'dumbbell.fill',
                            ex_objects: exObjects,
                            ex_details: formattedDetails.length > 0
                                ? formattedDetails
                                : [dayConfig.is_rest_day ? (dayConfig.rest_notes || 'Rest & Recovery Day') : 'No exercises added — Tap to log workout'],
                        };
                    });
                    setSchedule(mappedDays);
                    setLoading(false);
                    return;
                } else {
                    const formattedDetails = (routine.exercises || []).map((re: any) => {
                        const name = re.exercise?.name || re.exercise_name || 'Exercise';
                        return `${name} (${re.target_sets || 3}x${re.target_reps || '10'})`;
                    });
                    setSchedule([
                        {
                            day_index: 0,
                            day_label: routine.name,
                            day_letter: 'D1',
                            ex_label: routine.name,
                            ex_icon: 'dumbbell.fill',
                            ex_details: formattedDetails.length > 0 ? formattedDetails : ['No exercises added — Tap to log workout'],
                        },
                    ]);
                    setLoading(false);
                    return;
                }
            }

            // 2. Fallback to weekly schedule table or default
            setRoutineName(null);
            if (userId) {
                const { data } = await FitnessService.getWeeklySchedule(userId);
                if (data && data.length > 0) {
                    setSchedule(data);
                    setLoading(false);
                    return;
                }
            }
            setSchedule(DEFAULT_SCHEDULE);
        } catch {
            setRoutineName(null);
            setSchedule(DEFAULT_SCHEDULE);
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

    const getDayData = (index: number) => {
        const item = schedule.find(s => s.day_index === index);
        return item || schedule[index] || DEFAULT_SCHEDULE[index] || null;
    };

    const safeActiveIndex = activeDay >= schedule.length ? 0 : activeDay;
    const currentDayData = getDayData(safeActiveIndex);
    const isViewingToday = safeActiveIndex === todayIndex;
    const isRest = currentDayData?.ex_label?.toLowerCase().includes('rest') || currentDayData?.ex_label?.toLowerCase().includes('recovery');

    const activePillTextColor = isDark ? '#000000' : '#FFFFFF';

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
                    const isToday = index === todayIndex;
                    const dayIsRest = dayData?.ex_label?.toLowerCase().includes('rest') || dayData?.ex_label?.toLowerCase().includes('recovery');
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
                                        {isViewingToday ? 'TODAY' : DAYS[activeDay].toUpperCase()}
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
                            const displayExObjects = (currentDayData.ex_objects && currentDayData.ex_objects.length > 0)
                                ? currentDayData.ex_objects
                                : (currentDayData.ex_details || []).map((detailStr: string) => {
                                    const cleanName = detailStr.replace(/\s*\(\d+x[^)]+\)/gi, '').trim();
                                    const setsRepsMatch = detailStr.match(/\((\d+)x([^)]+)\)/);
                                    const catalogMedia = getExerciseMediaByName(cleanName);
                                    return {
                                        name: cleanName,
                                        target_sets: setsRepsMatch ? parseInt(setsRepsMatch[1], 10) : 3,
                                        target_reps: setsRepsMatch ? setsRepsMatch[2] : '10',
                                        gif_url: catalogMedia.gifUrl,
                                        poster_url: catalogMedia.posterUrl,
                                    };
                                });

                            if (displayExObjects.length > 0 && !isRest) {
                                return displayExObjects.map((exItem: any, i: number) => {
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
                                    {isRest ? (currentDayData.ex_details?.[0] || 'Rest & Recovery Day') : 'No specific exercises configured for this day.'}
                                </ThemedText>
                            );
                        })()}
                    </ScrollView>

                    {/* Inline "Log Workout" Action */}
                    {!isRest && (
                        <TouchableOpacity
                            style={[styles.startWorkoutBtn, { backgroundColor: primaryColor }]}
                            activeOpacity={0.8}
                            onPress={() => {
                                if (onLogWorkoutDay) {
                                    onLogWorkoutDay({
                                        title: currentDayData.ex_label,
                                        exercises: currentDayData.ex_details || []
                                    });
                                }
                            }}
                        >
                            <IconSymbol name="plus.circle.fill" size={14} color={activePillTextColor} />
                            <ThemedText style={[styles.startWorkoutBtnText, { color: activePillTextColor }]}>
                                Log {isViewingToday ? 'Today\'s' : DAYS[activeDay]} Workout
                            </ThemedText>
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
    startWorkoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 42,
        borderRadius: 12,
        gap: 8,
        marginTop: 2,
    },
    startWorkoutBtnText: {
        fontSize: 13,
        fontWeight: '800',
    },
});
