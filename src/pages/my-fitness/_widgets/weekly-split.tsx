import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import { UserSchedule } from '@/types';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface WeeklySplitProps {
    userId?: string;
}

export function WeeklySplit({ userId }: WeeklySplitProps) {
    const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
    const [schedule, setSchedule] = useState<UserSchedule[]>([]);
    const [loading, setLoading] = useState(true);

    const rawDay = new Date().getDay();
    const todayIndex = rawDay === 0 ? 6 : rawDay - 1;

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');

    const fetchSchedule = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        const { data } = await FitnessService.getWeeklySchedule(userId);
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
        return item || null;
    };

    return (
        <View>
            {loading ? (
                <View style={[styles.loadingContainer, { backgroundColor: cardBg }]}>
                    <ActivityIndicator color={accentColor} />
                </View>
            ) : schedule.length === 0 ? (
                <View style={[styles.emptyContainer, { backgroundColor: cardBg }]}>
                    <ThemedText style={styles.emptyText}>No schedule found.</ThemedText>
                    <Pressable style={[styles.seedButton, { backgroundColor: accentColor }]} onPress={handleSeed}>
                        <ThemedText style={styles.seedButtonText}>Load Defaults</ThemedText>
                    </Pressable>
                </View>
            ) : (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {DAYS.map((day, index) => {
                        const item = getDayData(index);
                        const isToday = index === todayIndex;
                        if (!item) return null;

                        return (
                            <Pressable
                                key={index}
                                activeOpacity={0.8}
                                onPress={() => setSelectedDayIndex(index)}
                            >
                                <LinearGradient
                                    colors={isToday ? [accentColor, '#7F56D9'] : [cardBg, cardBg]}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                    style={[
                                        styles.dayCard,
                                        { borderColor: isToday ? 'transparent' : border },
                                        isToday && styles.activeCardShadow
                                    ]}
                                >
                                    <View style={styles.dayHeader}>
                                        <ThemedText style={[
                                            styles.dayLabel,
                                            { color: isToday ? '#FFF' : secondaryColor }
                                        ]}>
                                            {day}
                                        </ThemedText>
                                        {isToday && <View style={styles.todayDot} />}
                                    </View>

                                    <View style={styles.iconContainer}>
                                        <IconSymbol
                                            name={item.ex_icon as any}
                                            size={20}
                                            color={isToday ? '#FFF' : accentColor}
                                        />
                                    </View>

                                    <ThemedText
                                        numberOfLines={1}
                                        style={[
                                            styles.splitLabel,
                                            { color: isToday ? '#FFF' : textColor }
                                        ]}
                                    >
                                        {item.ex_label}
                                    </ThemedText>
                                </LinearGradient>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            )}

            {/* Glassmorphic Detail Modal */}
            <Modal
                visible={selectedDayIndex !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedDayIndex(null)}
            >
                <Pressable style={styles.modalOverlay} onPress={() => setSelectedDayIndex(null)}>
                    <View style={[styles.modalContent, { backgroundColor: cardBg, borderColor: border }]}>
                        {selectedDayIndex !== null && getDayData(selectedDayIndex) && (
                            <>
                                <View style={styles.modalHeader}>
                                    <ThemedText style={[styles.modalTitle, { color: accentColor }]}>
                                        {getDayData(selectedDayIndex)?.ex_label}
                                    </ThemedText>
                                    <Pressable onPress={() => setSelectedDayIndex(null)}>
                                        <IconSymbol name="xmark.circle.fill" size={28} color={secondaryColor} />
                                    </Pressable>
                                </View>

                                <View style={styles.detailsList}>
                                    {getDayData(selectedDayIndex)?.ex_details?.map((detail: string, i: number) => (
                                        <View key={i} style={styles.detailItem}>
                                            <IconSymbol name="checkmark.circle.fill" size={20} color={accentColor} />
                                            <ThemedText style={styles.detailItemText}>{detail}</ThemedText>
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        height: 100,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        height: 100,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
        padding: 20,
    },
    emptyText: {
        opacity: 0.6,
        fontWeight: '600',
    },
    seedButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 8,
    },
    seedButtonText: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 12,
    },
    scrollContent: {
        paddingRight: 20,
        gap: 10,
    },
    dayCard: {
        width: 100,
        height: 110,
        borderRadius: 20,
        padding: 12,
        borderWidth: 1,
        justifyContent: 'space-between',
    },
    activeCardShadow: {
        shadowColor: "#7F56D9",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    dayHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    dayLabel: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    todayDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#FFF',
    },
    iconContainer: {
        alignItems: 'flex-start',
        marginBottom: 4,
    },
    splitLabel: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: -0.5,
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
        maxWidth: 340,
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '900',
    },
    detailsList: {
        gap: 12,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    detailItemText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
