import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessTrackingService } from '@/services/fitness-tracking.service';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, useColorScheme, View } from 'react-native';

interface SavedRoutinesProps {
    userId?: string;
    onCreateRoutine: () => void;
    onLogRoutine: (routineData: { title: string; exercises: string[] }) => void;
}

export function SavedRoutines({ userId, onCreateRoutine, onLogRoutine }: SavedRoutinesProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [routines, setRoutines] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;
        loadRoutines();
    }, [userId]);

    const loadRoutines = async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const { data } = await FitnessTrackingService.getUserRoutines(userId);
            if (data) {
                setRoutines(data);
            }
        } catch (e) {
            console.error('Failed to fetch routines:', e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                <ActivityIndicator size="small" color={primaryColor} />
            </View>
        );
    }

    if (routines.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <ThemedText style={[styles.emptyText, { color: secondaryText }]}>
                    No saved routines yet. Build custom workout splits to log them anytime with 1 tap.
                </ThemedText>
                <Pressable
                    style={[styles.createBtn, { backgroundColor: primaryColor }]}
                    onPress={onCreateRoutine}
                >
                    <IconSymbol name="plus" size={14} color="#FFF" />
                    <ThemedText style={styles.createBtnText}>Create Routine</ThemedText>
                </Pressable>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {routines.map((item) => {
                const structureDays = item.structure?.days || [];
                const exerciseCount = item.exercises?.length || 0;
                const formattedList = (item.exercises || []).map((e: any) => {
                    const name = e.exercise?.name || e.exercise_name || 'Exercise';
                    const sets = e.target_sets || 3;
                    const reps = e.target_reps || '10';
                    return `${name} (${sets}x${reps})`;
                });

                return (
                    <View key={item.id} style={[styles.routineCard, { backgroundColor: isDark ? '#1A1A1A' : '#F9FAFB', borderColor }]}>
                        <View style={styles.cardHeader}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.routineTitle}>{item.name}</ThemedText>
                                <ThemedText style={[styles.routineSub, { color: secondaryText }]}>
                                    {structureDays.length > 0 ? `${structureDays.length}-Day Split` : `${exerciseCount} exercises`}
                                </ThemedText>
                            </View>
                            <Pressable
                                style={[styles.startBtn, { backgroundColor: primaryColor }]}
                                onPress={() =>
                                    onLogRoutine({
                                        title: item.name,
                                        exercises: formattedList,
                                    })
                                }
                            >
                                <IconSymbol name="play.fill" size={12} color="#FFF" />
                                <ThemedText style={styles.startBtnText}>Start</ThemedText>
                            </Pressable>
                        </View>

                        {/* Day-Wise Split Chips (If multi-day structure exists) */}
                        {structureDays.length > 0 && (
                            <View style={styles.daysPreviewRow}>
                                {structureDays.map((d: any, idx: number) => (
                                    <View
                                        key={d.id || idx}
                                        style={[
                                            styles.dayChip,
                                            { backgroundColor: d.is_rest_day ? '#00E67618' : primaryColor + '18', borderColor: d.is_rest_day ? '#00E67640' : primaryColor + '40' },
                                        ]}
                                    >
                                        <IconSymbol
                                            name={d.is_rest_day ? 'heart.fill' : 'dumbbell.fill'}
                                            size={10}
                                            color={d.is_rest_day ? '#00E676' : primaryColor}
                                        />
                                        <ThemedText style={[styles.dayChipText, { color: d.is_rest_day ? '#00E676' : primaryColor }]}>
                                            {d.name || `Day ${d.day_number}`}
                                        </ThemedText>
                                    </View>
                                ))}
                            </View>
                        )}

                        {formattedList.length > 0 && (
                            <View style={styles.exercisePreviewRow}>
                                <ThemedText style={[styles.previewText, { color: secondaryText }]} numberOfLines={2}>
                                    {formattedList.join(' • ')}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 10,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 12,
        gap: 10,
    },
    emptyText: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    createBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
    },
    createBtnText: {
        color: '#FFF',
        fontSize: 13,
        fontWeight: '700',
    },
    routineCard: {
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    routineTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    routineSub: {
        fontSize: 12,
        marginTop: 2,
    },
    startBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
    },
    startBtnText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    daysPreviewRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 8,
    },
    dayChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
        borderWidth: 1,
    },
    dayChipText: {
        fontSize: 11,
        fontWeight: '600',
    },
    exercisePreviewRow: {
        marginTop: 8,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.06)',
    },
    previewText: {
        fontSize: 12,
        lineHeight: 16,
    },
});
