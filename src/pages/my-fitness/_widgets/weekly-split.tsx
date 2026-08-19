import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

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
}

export function WeeklySplit({ userId, onLogWorkoutDay }: WeeklySplitProps) {
    const rawDay = new Date().getDay();
    const todayIndex = rawDay === 0 ? 6 : rawDay - 1;

    const [activeDay, setActiveDay] = useState<number>(todayIndex);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    const fetchSchedule = useCallback(async () => {
        if (!userId) {
            setSchedule(DEFAULT_SCHEDULE);
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const { data } = await FitnessService.getWeeklySchedule(userId);
            if (data && data.length > 0) {
                setSchedule(data);
            } else {
                setSchedule(DEFAULT_SCHEDULE);
            }
        } catch {
            setSchedule(DEFAULT_SCHEDULE);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchSchedule();
    }, [fetchSchedule]);

    const getDayData = (index: number) => {
        const item = schedule.find(s => s.day_index === index);
        return item || DEFAULT_SCHEDULE[index] || null;
    };

    const currentDayData = getDayData(activeDay);
    const isViewingToday = activeDay === todayIndex;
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
            {/* 7-Day Strip (No scroll, perfectly balanced across screen) */}
            <View style={styles.daysRow}>
                {DAYS.map((dayName, index) => {
                    const isSelected = index === activeDay;
                    const isToday = index === todayIndex;
                    const dayData = getDayData(index);
                    const dayIsRest = dayData?.ex_label?.toLowerCase().includes('rest') || dayData?.ex_label?.toLowerCase().includes('recovery');

                    return (
                        <TouchableOpacity
                            key={index}
                            activeOpacity={0.7}
                            style={[
                                styles.dayPill,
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
                                {DAY_LETTERS[index]}
                            </ThemedText>

                            <IconSymbol
                                name={dayData?.ex_icon as any || (dayIsRest ? 'sparkles' : 'dumbbell.fill')}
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

                    {/* Inline Exercises Checklist */}
                    <View style={styles.exerciseList}>
                        {currentDayData.ex_details && currentDayData.ex_details.length > 0 ? (
                            currentDayData.ex_details.map((detail: string, i: number) => (
                                <View key={i} style={styles.exerciseItemRow}>
                                    <IconSymbol
                                        name={isRest ? 'sparkles' : 'checkmark.circle.fill'}
                                        size={14}
                                        color={isRest ? '#12B76A' : primaryColor}
                                    />
                                    <ThemedText style={styles.exerciseItemText}>
                                        {detail}
                                    </ThemedText>
                                </View>
                            ))
                        ) : (
                            <ThemedText style={{ fontSize: 13, opacity: 0.5, fontStyle: 'italic' }}>
                                No specific exercises configured for this day.
                            </ThemedText>
                        )}
                    </View>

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
    loadingContainer: {
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    daysRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 6,
    },
    dayPill: {
        flex: 1,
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
