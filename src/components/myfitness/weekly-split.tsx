import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeeklySplitProps {
    userId?: string;
}

export function WeeklySplit({ userId }: WeeklySplitProps) {
    const [activeTab, setActiveTab] = useState<'exercise' | 'food'>('exercise');
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // JS Sunday is 0, Monday is 1... Our array is Mon-Sun
    const rawDay = new Date().getDay();
    const todayIndex = rawDay === 0 ? 6 : rawDay - 1;

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const fetchSchedule = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        const { data, error } = await FitnessService.getWeeklySchedule(userId);
        if (data && data.length > 0) {
            setSchedule(data);
        } else {
            setSchedule([]);
        }
        setLoading(false);
    }, [userId]);

    useEffect(() => {
        fetchSchedule();
    }, [fetchSchedule]);

    const handleSeed = async () => {
        if (!userId) return;
        setLoading(true);
        const { error } = await FitnessService.seedSchedule(userId);
        if (!error) {
            fetchSchedule();
        } else {
            setLoading(false);
        }
    };

    const getDayData = (index: number) => {
        const item = schedule.find(s => s.day_index === index);
        if (!item) return null;

        if (activeTab === 'exercise') {
            return {
                day: DAYS[index],
                label: item.ex_label,
                muscles: item.ex_muscles,
                icon: item.ex_icon,
                details: item.ex_details || []
            };
        } else {
            return {
                day: DAYS[index],
                label: item.nut_label,
                calories: item.nut_calories,
                protein: item.nut_protein,
                icon: item.nut_icon,
                details: item.nut_details || []
            };
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>WEEKLY SPLIT</ThemedText>
            </View>

            {/* Tab Switcher */}
            <View style={[styles.tabContainer, { backgroundColor: badgeBg }]}>
                <Pressable
                    style={[styles.tab, activeTab === 'exercise' && { backgroundColor: cardBg }]}
                    onPress={() => setActiveTab('exercise')}
                >
                    <IconSymbol name="dumbbell.fill" size={16} color={activeTab === 'exercise' ? accentColor : secondaryColor} />
                    <ThemedText style={[styles.tabText, { color: activeTab === 'exercise' ? textColor : secondaryColor }]}>
                        Exercise
                    </ThemedText>
                </Pressable>
                <Pressable
                    style={[styles.tab, activeTab === 'food' && { backgroundColor: cardBg }]}
                    onPress={() => setActiveTab('food')}
                >
                    <IconSymbol name="bolt.fill" size={16} color={activeTab === 'food' ? accentColor : secondaryColor} />
                    <ThemedText style={[styles.tabText, { color: activeTab === 'food' ? textColor : secondaryColor }]}>
                        Nutrition
                    </ThemedText>
                </Pressable>
            </View>

            {/* Content */}
            <View style={{ minHeight: 140 }}>
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator color={accentColor} />
                    </View>
                ) : schedule.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <ThemedText style={styles.emptyText}>No schedule found.</ThemedText>
                        <Pressable style={[styles.seedButton, { backgroundColor: accentColor }]} onPress={handleSeed}>
                            <ThemedText style={styles.seedButtonText}>Load Defaults</ThemedText>
                        </Pressable>
                    </View>
                ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                        {DAYS.map((day, index) => {
                            const item = getDayData(index);
                            if (!item) return null;
                            return (
                                <Pressable
                                    key={index}
                                    style={[
                                        styles.dayCard,
                                        { borderColor: border },
                                        index === todayIndex && { borderColor: accentColor, borderWidth: 2, backgroundColor: accentColor + '05' }
                                    ]}
                                    onPress={() => setSelectedDayIndex(index)}
                                >
                                    <View style={styles.cardHeader}>
                                        <ThemedText style={[styles.dayLabel, { color: index === todayIndex ? accentColor : secondaryColor }]}>
                                            {item.day}
                                            {index === todayIndex && " • TODAY"}
                                        </ThemedText>
                                    </View>
                                    <View style={[styles.iconCircle, { backgroundColor: accentColor + '20' }]}>
                                        <IconSymbol name={item.icon as any} size={18} color={accentColor} />
                                    </View>
                                    <ThemedText style={[styles.splitLabel, { color: textColor }]}>{item.label}</ThemedText>
                                    {activeTab === 'exercise' ? (
                                        <ThemedText style={[styles.detailText, { color: secondaryColor }]} numberOfLines={2}>
                                            {item.muscles}
                                        </ThemedText>
                                    ) : (
                                        <View>
                                            <ThemedText style={[styles.detailText, { color: secondaryColor }]}>
                                                {item.calories} cal
                                            </ThemedText>
                                            <ThemedText style={[styles.detailText, { color: secondaryColor }]}>
                                                {item.protein} protein
                                            </ThemedText>
                                        </View>
                                    )}
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                )}
            </View>

            {/* Detail Modal */}
            <Modal
                visible={selectedDayIndex !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedDayIndex(null)}
            >
                <Pressable style={styles.modalOverlay} onPress={() => setSelectedDayIndex(null)}>
                    <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
                        {selectedDayIndex !== null && getDayData(selectedDayIndex) && (
                            <>
                                <View style={styles.modalHeader}>
                                    <View>
                                        <ThemedText style={styles.modalDay}>{getDayData(selectedDayIndex)?.day} Details</ThemedText>
                                        <ThemedText style={[styles.modalTitle, { color: accentColor }]}>
                                            {getDayData(selectedDayIndex)?.label}
                                        </ThemedText>
                                    </View>
                                    <Pressable onPress={() => setSelectedDayIndex(null)}>
                                        <IconSymbol name="xmark" size={28} color={secondaryColor} />
                                    </Pressable>
                                </View>

                                <View style={styles.detailsList}>
                                    {getDayData(selectedDayIndex)?.details.map((detail: string, i: number) => (
                                        <View key={i} style={styles.detailItem}>
                                            <IconSymbol name="checkmark" size={16} color={accentColor} />
                                            <ThemedText style={styles.detailItemText}>{detail}</ThemedText>
                                        </View>
                                    ))}
                                </View>

                                <Pressable
                                    style={[styles.modalButton, { backgroundColor: accentColor }]}
                                    onPress={() => setSelectedDayIndex(null)}
                                >
                                    <ThemedText style={styles.modalButtonText}>Close</ThemedText>
                                </Pressable>
                            </>
                        )}
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    header: {
        marginBottom: 12,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    tabContainer: {
        flexDirection: 'row',
        padding: 4,
        borderRadius: 12,
        marginBottom: 16,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 6,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 10,
    },
    dayCard: {
        width: 100,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
    },
    dayLabel: {
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 8,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    splitLabel: {
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 4,
    },
    detailText: {
        fontSize: 10,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 14,
    },
    cardHeader: {
        width: '100%',
        alignItems: 'center',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 24,
        padding: 24,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    modalDay: {
        fontSize: 14,
        fontWeight: '700',
        opacity: 0.6,
        textTransform: 'uppercase',
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '900',
    },
    detailsList: {
        gap: 12,
        marginBottom: 24,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    detailItemText: {
        fontSize: 15,
        fontWeight: '600',
    },
    modalButton: {
        height: 50,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '800',
    },
    loadingContainer: {
        height: 140,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        height: 140,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    emptyText: {
        fontSize: 14,
        opacity: 0.6,
        fontWeight: '600',
    },
    seedButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
    },
    seedButtonText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '700',
    }
});
