import { durationLabel } from '@/utils/fitness-progress';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

interface WorkoutHistoryModalProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    sessionId?: string;
}

export function WorkoutHistoryModal({ visible, onClose, userId, sessionId }: WorkoutHistoryModalProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const loadHistory = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const { data, error } = await FitnessService.getHistory(userId, 50, sessionId);
            if (error) throw error;
            if (data) {
                setHistory(data);
            }
        } catch (e) {
            setHistory([]);
            console.error('Failed to load workout history:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [userId, sessionId]);

    useEffect(() => {
        if (!visible || !userId) return;
        const pendingLoad = setTimeout(() => { void loadHistory(); }, 0);
        return () => clearTimeout(pendingLoad);
    }, [visible, userId, loadHistory]);

    const handleRefresh = () => {
        setRefreshing(true);
        loadHistory();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <Pressable style={styles.backdrop} onPress={onClose} />
            <View style={[styles.sheetContent, { backgroundColor: cardColor, borderColor }]}>
                {/* Handle Bar */}
                <View style={styles.handleBar} />

                {/* Header */}
                <View style={styles.sheetHeader}>
                    <View>
                        <ThemedText style={styles.sheetTitle}>{sessionId ? 'Workout details' : 'Recent workouts'}</ThemedText>
                        <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                            Past completed sessions & personal records
                        </ThemedText>
                    </View>
                    <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                        <IconSymbol name="xmark" size={20} color={secondaryText} />
                    </TouchableOpacity>
                </View>

                {/* Body */}
                {loading && !refreshing ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={primaryColor} />
                    </View>
                ) : history.length === 0 ? (
                    <View style={styles.centerBox}>
                        <IconSymbol name="dumbbell.fill" size={40} color={secondaryText} />
                        <ThemedText style={styles.emptyTitle}>No Workouts Logged Yet</ThemedText>
                        <ThemedText style={styles.emptySub}>
                            Log a workout or finish a live session to see your progress history here.
                        </ThemedText>
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollBody}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={primaryColor} />
                        }
                    >
                        {history.map((session) => {
                            const finished = session.ended_at || session.started_at || session.created_at;
                            const dateStr = finished
                                ? new Date(finished).toLocaleDateString(undefined, {
                                      weekday: 'short',
                                      month: 'short',
                                      day: 'numeric',
                                  })
                                : 'Recent Session';

                            return (
                                <View
                                    key={session.id}
                                    style={[styles.historyCard, { backgroundColor: isDark ? '#171717' : '#F9FAFB', borderColor }]}
                                >
                                    {/* Card Header */}
                                    <View style={styles.cardTopRow}>
                                        <View style={{ flex: 1 }}>
                                            <ThemedText style={styles.workoutTitle}>{session.title || 'Workout'}</ThemedText>
                                            <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                                {dateStr} • {durationLabel(session.duration)}
                                            </ThemedText>
                                        </View>
                                        <View
                                            style={[
                                                styles.typeTag,
                                                { backgroundColor: primaryColor + '18', borderColor: primaryColor + '40' },
                                            ]}
                                        >
                                            <ThemedText style={[styles.typeTagText, { color: primaryColor }]}>
                                                {session.workout_type || 'Strength'}
                                            </ThemedText>
                                        </View>
                                    </View>

                                    {/* Session Metrics Row */}
                                    {(session.calories_burned > 0 || session.notes) && (
                                        <View style={styles.metricsRow}>
                                            {session.calories_burned > 0 && (
                                                <View style={styles.metricBadge}>
                                                    <IconSymbol name="flame.fill" size={12} color="#F04438" />
                                                    <ThemedText style={styles.metricText}>
                                                        {session.calories_burned} kcal
                                                    </ThemedText>
                                                </View>
                                            )}
                                            {session.notes && (
                                                <ThemedText style={styles.notesText} numberOfLines={2}>
                                                    {`"${session.notes}"`}
                                                </ThemedText>
                                            )}
                                        </View>
                                    )}

                                    {/* Exercises & Sets Breakdown */}
                                    <View style={styles.exercisesList}>
                                        {session.exercises?.map((ex: any) => {
                                            const sets = ex.sets || [];
                                            const hasPR = sets.some((s: any) => s.is_pr);

                                            return (
                                                <View key={ex.id} style={styles.exerciseItem}>
                                                    <View style={styles.exerciseNameRow}>
                                                        <ThemedText style={styles.exerciseNameText}>
                                                            {ex.exercise_name}
                                                        </ThemedText>
                                                        {hasPR && (
                                                            <View style={styles.prBadge}>
                                                                <ThemedText style={styles.prBadgeText}>🏆 PR</ThemedText>
                                                            </View>
                                                        )}
                                                    </View>

                                                    <View style={styles.setsChipsRow}>
                                                        {sets.map((s: any, idx: number) => (
                                                            <View
                                                                key={s.id || idx}
                                                                style={[
                                                                    styles.setChip,
                                                                    {
                                                                        backgroundColor: s.is_pr
                                                                            ? '#FEF0C7'
                                                                            : isDark
                                                                            ? '#262626'
                                                                            : '#EAECF0',
                                                                    },
                                                                ]}
                                                            >
                                                                <ThemedText
                                                                    numberOfLines={1}
                                                                    style={[
                                                                        styles.setChipText,
                                                                        { color: s.is_pr ? '#DC6803' : textColor },
                                                                    ]}
                                                                >
                                                                    {s.weight
                                                                        ? `${Number(Number(s.weight).toFixed(2))} kg × ${s.reps} reps`
                                                                        : `${s.reps} reps`}
                                                                </ThemedText>
                                                            </View>
                                                        ))}
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </View>
                            );
                        })}
                    </ScrollView>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    sheetContent: {
        height: '80%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    handleBar: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(150,150,150,0.3)',
        alignSelf: 'center',
        marginBottom: 12,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    closeBtn: {
        padding: 4,
    },
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginTop: 12,
    },
    emptySub: {
        fontSize: 13,
        textAlign: 'center',
        opacity: 0.7,
        marginTop: 4,
    },
    scrollBody: {
        paddingBottom: 40,
    },
    historyCard: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 14,
        marginBottom: 12,
    },
    cardTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    workoutTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    typeTag: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        borderWidth: 1,
    },
    typeTagText: {
        fontSize: 11,
        fontWeight: '700',
    },
    metricsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
    },
    metricBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(240, 68, 56, 0.1)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    metricText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#F04438',
    },
    notesText: {
        fontSize: 12,
        fontStyle: 'italic',
        opacity: 0.8,
        flex: 1,
    },
    exercisesList: {
        marginTop: 12,
        gap: 10,
    },
    exerciseItem: {
        gap: 4,
    },
    exerciseNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    exerciseNameText: {
        fontSize: 13,
        fontWeight: '600',
    },
    prBadge: {
        backgroundColor: '#FEF0C7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    prBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#DC6803',
    },
    setsChipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    setChip: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    setChipText: {
        fontSize: 12,
        lineHeight: 18,
        paddingRight: 2,
        fontWeight: '600',
    },
});
