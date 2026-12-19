import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessTrackingService } from '@/services/fitness-tracking.service';
import { OFFICIAL_ROUTINE_TEMPLATES } from '@/constants/routine-templates';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { splitKey } from '@/utils/fitness-progress';

interface SelectSplitModalProps {
    visible: boolean;
    onClose: () => void;
    userId?: string;
    onSelectRoutine: (routine: any) => void;
    onCreateNewRoutine: () => void;
}

export function SelectSplitModal({
    visible,
    onClose,
    userId,
    onSelectRoutine,
    onCreateNewRoutine,
}: SelectSplitModalProps) {
    const insets = useSafeAreaInsets();
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const [routines, setRoutines] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeRoutineId, setActiveRoutineId] = useState<string | null>('template-classic-7day');

    useEffect(() => {
        if (!visible) return;
        let active = true;
        const loadRoutinesAndActiveId = async () => {
            try {
                const savedActiveId = await AsyncStorage.getItem(splitKey(userId || ''));
                if (!active) return;
                setActiveRoutineId(savedActiveId || 'template-classic-7day');
                if (userId) {
                    const { data, error } = await FitnessTrackingService.getUserRoutines(userId);
                    if (error || !data) throw error;
                    if (active && data) setRoutines(data);
                }
            } catch {
                if (active) { setFailed(true); setRoutines([]); setActiveRoutineId(null); }
            } finally {
                if (active) setLoading(false);
            }
        };
        const pendingLoad = setTimeout(() => {
            setFailed(false);
            setLoading(true);
            void loadRoutinesAndActiveId();
        }, 0);
        return () => {
            active = false;
            clearTimeout(pendingLoad);
        };
    }, [visible, userId, retry]);

    const handleApplySplit = async (routine: any) => {
        try {
            await AsyncStorage.setItem(splitKey(userId || ''), routine.id);
            setActiveRoutineId(routine.id);
            onSelectRoutine(routine);
            Alert.alert('Active Routine Updated', `"${routine.name}" is now your active weekly training routine!`);
            onClose();
        } catch (e) {
            console.error('Failed to apply active routine:', e);
            Alert.alert('Error', 'Failed to update active routine. Please try again.');
        }
    };

    const renderRoutineCard = (item: any, isTemplate: boolean = false) => {
        const isCurrentActive = activeRoutineId === item.id;
        const structureDays = item.structure?.days || [];
        const exerciseCount = item.exercises?.length || 0;

        return (
            <View
                key={item.id}
                style={[
                    styles.routineCard,
                    {
                        backgroundColor: isDark ? '#1A1A1A' : '#F9FAFB',
                        borderColor: isCurrentActive ? primaryColor : borderColor,
                        borderWidth: isCurrentActive ? 2 : 1,
                    },
                ]}
            >
                <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <ThemedText style={styles.routineTitle}>{item.name}</ThemedText>
                            {isCurrentActive && (
                                <View style={[styles.activeBadge, { backgroundColor: primaryColor + '20' }]}>
                                    <ThemedText style={[styles.activeBadgeText, { color: primaryColor }]}>Active</ThemedText>
                                </View>
                            )}
                            {isTemplate && (
                                <View style={[styles.templateBadge, { backgroundColor: '#FF950020' }]}>
                                    <ThemedText style={[styles.templateBadgeText, { color: '#FF9500' }]}>Starter Plan</ThemedText>
                                </View>
                            )}
                        </View>
                        <ThemedText style={[styles.routineSub, { color: secondaryText }]} numberOfLines={2}>
                            {item.description || (structureDays.length > 0 ? `${structureDays.length}-Day Training Split` : `${exerciseCount} Exercises`)}
                        </ThemedText>
                    </View>

                    <Pressable
                        style={[
                            styles.applyBtn,
                            { backgroundColor: isCurrentActive ? primaryColor + '20' : primaryColor, borderColor: primaryColor },
                        ]}
                        onPress={() => handleApplySplit(item)}
                    >
                        <ThemedText style={[styles.applyBtnText, { color: isCurrentActive ? primaryColor : (isDark ? '#000000' : '#FFFFFF') }]}>
                            {isCurrentActive ? 'Active' : 'Apply'}
                        </ThemedText>
                    </Pressable>
                </View>

                {/* Day Breakdown Chips */}
                {structureDays.length > 0 && (
                    <View style={styles.daysPreviewRow}>
                        {structureDays.map((d: any, idx: number) => (
                            <View
                                key={d.id || idx}
                                style={[
                                    styles.dayChip,
                                    {
                                        backgroundColor: d.is_rest_day ? '#00E67615' : primaryColor + '15',
                                        borderColor: d.is_rest_day ? '#00E67640' : primaryColor + '40',
                                    },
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
            </View>
        );
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
            <View style={[styles.container, { backgroundColor: bgColor, paddingTop: insets.top }]}>
                {/* Modal Header */}
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <Pressable onPress={onClose} hitSlop={12}>
                        <ThemedText style={{ color: secondaryText, fontSize: 16 }}>Cancel</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.headerTitle}>Manage Active Routine</ThemedText>
                    <Pressable onPress={() => { onClose(); onCreateNewRoutine(); }} hitSlop={12}>
                        <ThemedText style={{ color: primaryColor, fontSize: 15, fontWeight: '700' }}>+ Create</ThemedText>
                    </Pressable>
                </View>

                {loading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="large" color={primaryColor} />
                    </View>
                ) : (
                    <ScrollView style={styles.content} contentContainerStyle={{ gap: 18, paddingBottom: insets.bottom + 30 }}>
                        {failed && <Pressable onPress={() => setRetry(n => n + 1)} style={{ paddingVertical: 16 }}>
                            <ThemedText type="link">Saved routines unavailable. Retry</ThemedText>
                        </Pressable>}
                        {/* Section 1: User Custom Routines */}
                        {routines.length > 0 && (
                            <View style={styles.section}>
                                <View style={styles.sectionHeaderRow}>
                                    <ThemedText style={styles.sectionTitle}>My Custom Routines</ThemedText>
                                    <ThemedText style={[styles.sectionCount, { color: secondaryText }]}>
                                        {routines.length} saved
                                    </ThemedText>
                                </View>
                                <View style={{ gap: 10 }}>
                                    {routines.map((item) => renderRoutineCard(item, false))}
                                </View>
                            </View>
                        )}

                        {/* Section 2: Official Starter Templates */}
                        <View style={styles.section}>
                            <View style={styles.sectionHeaderRow}>
                                <ThemedText style={styles.sectionTitle}>Official Starter Plans</ThemedText>
                                <ThemedText style={[styles.sectionCount, { color: secondaryText }]}>
                                    Curated templates
                                </ThemedText>
                            </View>
                            <View style={{ gap: 10 }}>
                                {OFFICIAL_ROUTINE_TEMPLATES.map((item) => renderRoutineCard(item, true))}
                            </View>
                        </View>

                        {/* Create Custom CTA Banner */}
                        <Pressable
                            style={[styles.createBannerCard, { backgroundColor: primaryColor + '12', borderColor: primaryColor }]}
                            onPress={() => {
                                onClose();
                                onCreateNewRoutine();
                            }}
                        >
                            <IconSymbol name="plus.circle.fill" size={24} color={primaryColor} />
                            <View style={{ flex: 1 }}>
                                <ThemedText style={[styles.createBannerTitle, { color: primaryColor }]}>Build Custom Routine Split</ThemedText>
                                <ThemedText style={[styles.createBannerSub, { color: secondaryText }]}>
                                    Design a personalized multi-day workout split with custom exercises and rest days.
                                </ThemedText>
                            </View>
                        </Pressable>
                    </ScrollView>
                )}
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
    section: {
        gap: 8,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        color: '#888',
    },
    sectionCount: {
        fontSize: 12,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 10,
    },
    routineCard: {
        borderRadius: 14,
        padding: 14,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    routineTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    activeBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
    },
    activeBadgeText: {
        fontSize: 10,
        fontWeight: '700',
    },
    templateBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
    },
    templateBadgeText: {
        fontSize: 10,
        fontWeight: '700',
    },
    routineSub: {
        fontSize: 12,
        marginTop: 2,
    },
    applyBtn: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 16,
        borderWidth: 1,
    },
    applyBtnText: {
        fontSize: 13,
        fontWeight: '700',
    },
    daysPreviewRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.06)',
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
    createBannerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginTop: 6,
    },
    createBannerTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    createBannerSub: {
        fontSize: 12,
        marginTop: 2,
        lineHeight: 16,
    },
});
