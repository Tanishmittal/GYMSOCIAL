import { useLocalDay } from '@/hooks/use-local-day';
import { localDateKey as toLocalIso } from '@/utils/date';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { ActivityFilterCategory, ActivityItem, historyPeriod, weekEnding } from '../activity-data';
import { useActivityLog } from '../use-activity-log';
import type { HeatmapDay } from '../useMyFitnessPage';
import { CategoryTrendChart } from './category-trend-chart';

interface ActivityLogWidgetProps {
    userId?: string;
    heatmap?: HeatmapDay[];
    onSelectWorkoutHistory?: (id: string) => void;
    calorieTarget: number;
    showConsistency: boolean;
    revision: string;
    waterMl?: number;
}

function getHeatmapColor(score: number, isDark: boolean, primaryColor: string) {
    if (score === 0) return isDark ? '#262626' : '#EAECF0';
    if (score === 1) return isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.18)';
    if (score === 2) return isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)';
    return primaryColor;
}

export function ActivityLogWidget({ userId, heatmap: heatmapProp, onSelectWorkoutHistory, calorieTarget, revision, showConsistency, waterMl }: ActivityLogWidgetProps) {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const [activeFilter, setActiveFilter] = useState<ActivityFilterCategory>('all');
    // Date Filtering State (defaults to 'today')
    const [selectedDateKey, setSelectedDateKey] = useState<string>('today');
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    const localDay = useLocalDay();
    const [page, setPage] = useState(0);
    const range = historyPeriod(localDay, page);

    // Generate recent dates for dropdown
    const dateOptions = useMemo(() => {
        const list = weekEnding(localDay).reverse().map(({ dateIso }, i) => ({
            key: i === 0 ? 'today' : i === 1 ? 'yesterday' : dateIso,
            label: i === 0 ? 'Today' : i === 1 ? 'Yesterday' :
                new Date(dateIso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
            isoDate: dateIso,
        }));
        list.push({ key: 'all', label: 'Recent history', isoDate: '' });
        return list;
    }, [localDay]);

    const selectedOption = useMemo(() => {
        return dateOptions.find((opt) => opt.key === selectedDateKey) || dateOptions[0];
    }, [dateOptions, selectedDateKey]);

    const { missing, filteredActivities, trendData, workoutStats, statsFailed, retryStats, loading, error, refresh } =
        useActivityLog(userId, localDay, revision, selectedOption.isoDate, activeFilter, primaryColor, waterMl, selectedOption.isoDate ? 0 : page);
    const days = heatmapProp?.slice(-28) ?? [];

    const filterChips: { key: ActivityFilterCategory; label: string; icon: ActivityItem['icon'] }[] = [
        { key: 'all', label: 'All', icon: 'clock.fill' },
        { key: 'pr', label: 'PRs', icon: 'medal.fill' },
        { key: 'workout', label: 'Workout', icon: 'figure.run' },
        { key: 'nutrition', label: 'Food', icon: 'fork.knife' },
        { key: 'weight', label: 'Weight', icon: 'scalemass.fill' },
        { key: 'water', label: 'Water', icon: 'drop.fill' },
    ];

    const handleItemPress = (item: ActivityItem) => {
        if (item.type === 'weight') {
            router.push({ pathname: '/record/[id]', params: { id: 'body-weight', name: 'Body Weight' } });
        } else if (item.type === 'nutrition' || item.type === 'water') {
            router.push({ pathname: '/log-nutrition', params: { date: toLocalIso(item.timestamp) } });
        } else if (item.type === 'workout' && onSelectWorkoutHistory) {
            onSelectWorkoutHistory(item.id);
        } else if (item.type === 'pr') {
            router.push({ pathname: '/record/[id]', params: { id: item.id, name: item.title } });
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: cardColor, borderColor }]}>
            {/* Header Title & Date Selector Dropdown Button */}
            <View style={styles.headerRow}>
                <View style={styles.titleGroup}>
                    <IconSymbol name="list.bullet.rectangle.fill" size={16} color={primaryColor} />
                    <ThemedText style={styles.titleText}>ACTIVITY LOG</ThemedText>

                    {/* Date Dropdown Pill */}
                    <TouchableOpacity
                        style={[styles.dateDropdownBtn, { backgroundColor: isDark ? '#1C1C1E' : '#F2F4F7', borderColor }]}
                        onPress={() => setIsDatePickerOpen(true)}
                        activeOpacity={0.7}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <IconSymbol name="calendar" size={12} color={primaryColor} />
                        <ThemedText style={[styles.dateDropdownText, { color: primaryColor }]}>
                            {selectedOption.label}
                        </ThemedText>
                        <IconSymbol name="chevron.down" size={10} color={secondaryText} />
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    accessibilityRole="button" accessibilityLabel="Refresh activity"
                    onPress={refresh} style={styles.refreshBtn} disabled={loading}
                >
                    <IconSymbol name="arrow.clockwise" size={18} color={secondaryText} />
                </TouchableOpacity>
            </View>


            {/* Date Selector Modal */}
            <Modal
                visible={isDatePickerOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setIsDatePickerOpen(false)}
            >
                <Pressable style={styles.modalBackdrop} onPress={() => setIsDatePickerOpen(false)}>
                    <View style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]}>
                        <View style={styles.modalHeader}>
                            <ThemedText style={styles.modalTitle}>Select Date Filter</ThemedText>
                            <TouchableOpacity onPress={() => setIsDatePickerOpen(false)} accessibilityLabel="Close date filter" accessibilityRole="button" style={styles.refreshBtn}>
                                <IconSymbol name="xmark.circle.fill" size={20} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                            {dateOptions.map((opt) => {
                                const isSelected = opt.key === selectedOption.key;
                                return (
                                    <TouchableOpacity
                                        key={opt.key}
                                        style={[
                                            styles.dateOptionRow,
                                            {
                                                backgroundColor: isSelected
                                                    ? primaryColor + '18'
                                                    : isDark
                                                        ? '#141414'
                                                        : '#F9FAFB',
                                                borderColor: isSelected ? primaryColor : borderColor,
                                            },
                                        ]}
                                        onPress={() => {
                                            setSelectedDateKey(opt.key);
                                            setPage(0);
                                            setIsDatePickerOpen(false);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                            <IconSymbol
                                                name={opt.key === 'all' ? 'clock.fill' : 'calendar'}
                                                size={14}
                                                color={isSelected ? primaryColor : secondaryText}
                                            />
                                            <ThemedText
                                                style={[
                                                    styles.dateOptionText,
                                                    { fontWeight: isSelected ? '700' : '500', color: isSelected ? primaryColor : undefined },
                                                ]}
                                            >
                                                {opt.label}
                                            </ThemedText>
                                        </View>
                                        {isSelected && <IconSymbol name="checkmark" size={14} color={primaryColor} />}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                </Pressable>
            </Modal>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}
                style={styles.tabStripOuterWrapper}
                contentContainerStyle={[styles.tabStripScrollContent, { borderBottomColor: borderColor }]}>
                {filterChips.map(chip => {
                    const selected = activeFilter === chip.key;
                    const color = selected ? primaryColor : secondaryText;
                    return (
                        <TouchableOpacity key={chip.key} accessibilityRole="tab" accessibilityState={{ selected }}
                            style={[styles.tabStripItem, { borderBottomColor: selected ? primaryColor : 'transparent' }]}
                            onPress={() => setActiveFilter(chip.key)}>
                            <IconSymbol name={chip.icon} size={14} color={color} />
                            <ThemedText style={[styles.tabStripText, { color, fontWeight: selected ? '700' : '500' }]}>
                                {chip.label}
                            </ThemedText>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* LEAN 1-ROW CONSISTENCY MATRIX (Visible only on 'all' tab) */}
            {showConsistency && days.length > 0 && activeFilter === 'all' && !loading && !error && (
                <View style={[styles.leanMatrixContainer, { backgroundColor: isDark ? '#141414' : '#FAFAFA', borderColor }]}>
                    <View style={styles.leanMatrixHeader}>
                        <ThemedText style={[styles.leanMatrixTitle, { color: secondaryText }]}>
                            28-DAY CONSISTENCY
                        </ThemedText>
                        <ThemedText style={[styles.leanMatrixSub, { color: secondaryText }]}>
                            {days.filter(day => day.score > 0).length} days tracked
                        </ThemedText>
                    </View>

                    <View style={styles.leanMatrixRow}>
                        {days.map(day => (
                            <View key={day.date} style={[styles.leanCell,
                                { backgroundColor: getHeatmapColor(day.score, isDark, primaryColor) }]} />
                        ))}
                    </View>
                </View>
            )}

            {/* PERFORMANCE OVERVIEW STATS ROW (Visible only on PR tab) */}
            {activeFilter === 'pr' && !loading && !error && statsFailed && (
                <TouchableOpacity accessibilityRole="button" onPress={retryStats} style={styles.retryBtn}>
                    <ThemedText type="link">Could not load workout totals. Retry</ThemedText>
                </TouchableOpacity>
            )}
            {activeFilter === 'pr' && !loading && !error && workoutStats && (
                <View style={styles.statsRow}>
                    <View style={[styles.statBox, { backgroundColor: isDark ? '#141414' : '#F9FAFB', borderColor }]}>
                        <View style={[styles.statIconCircle, { backgroundColor: primaryColor + '18' }]}>
                            <IconSymbol name="barbell.fill" size={16} color={primaryColor} />
                        </View>
                        <ThemedText style={styles.statVal}>{workoutStats.workouts}</ThemedText>
                        <ThemedText style={[styles.statLbl, { color: secondaryText }]}>Workouts</ThemedText>
                    </View>

                    <View style={[styles.statBox, { backgroundColor: isDark ? '#141414' : '#F9FAFB', borderColor }]}>
                        <View style={[styles.statIconCircle, { backgroundColor: '#F0443818' }]}>
                            <IconSymbol name="chart.bar.fill" size={16} color="#F04438" />
                        </View>
                        <ThemedText style={styles.statVal}>
                            {workoutStats.volume > 1000 ? `${(workoutStats.volume / 1000).toFixed(1)}k` : String(workoutStats.volume)}
                        </ThemedText>
                        <ThemedText style={[styles.statLbl, { color: secondaryText }]}>Volume (kg)</ThemedText>
                    </View>

                    <View style={[styles.statBox, { backgroundColor: isDark ? '#141414' : '#F9FAFB', borderColor }]}>
                        <View style={[styles.statIconCircle, { backgroundColor: '#12B76A18' }]}>
                            <IconSymbol name="clock.fill" size={16} color="#12B76A" />
                        </View>
                        <ThemedText style={styles.statVal}>{workoutStats.hours}</ThemedText>
                        <ThemedText style={[styles.statLbl, { color: secondaryText }]}>Hours</ThemedText>
                    </View>
                </View>
            )}

            {/* Visual Category Analytics Trend Chart (Hidden for 'all') */}
            {page === 0 && activeFilter !== 'all' && trendData && !loading && !error && (
                <CategoryTrendChart
                    calTarget={calorieTarget}
                    filter={activeFilter}
                    trendData={trendData}
                    primaryColor={primaryColor}
                    secondaryText={secondaryText}
                    borderColor={borderColor}
                    isDark={isDark}
                />
            )}

            {!selectedOption.isoDate && (
                <View style={{ alignItems: 'center', gap: 4 }}>
                    <ThemedText style={{ color: secondaryText }}>{range.start} – {range.end}</ThemedText>
                    <View style={{ flexDirection: 'row', gap: 24 }}>
                        <TouchableOpacity accessibilityRole="button" style={{ padding: 12 }} onPress={() => setPage(p => p + 1)}>
                            <ThemedText type="link">Older</ThemedText>
                        </TouchableOpacity>
                        {page > 0 && <TouchableOpacity accessibilityRole="button" style={{ padding: 12 }} onPress={() => setPage(p => Math.max(0, p - 1))}>
                            <ThemedText type="link">Newer</ThemedText>
                        </TouchableOpacity>}
                    </View>
                </View>
            )}
            {/* Feed List States */}
            {!error && activeFilter === 'all' && missing.length > 0 && (
                <TouchableOpacity accessibilityRole="button" onPress={refresh} style={styles.retryBtn}>
                    <ThemedText type="link">Unavailable ({missing.join(', ')}). Tap to retry</ThemedText>
                </TouchableOpacity>
            )}
            {loading ? (
                <ActivityIndicator style={{ padding: 24 }} color={primaryColor} />
            ) : error ? (
                <View style={styles.emptyState}>
                    <IconSymbol name="questionmark.circle.fill" size={24} color="#F04438" />
                    <ThemedText style={[styles.emptyText, { color: secondaryText }]}>{error}</ThemedText>
                    {userId && <TouchableOpacity onPress={refresh} style={styles.retryBtn}>
                        <ThemedText style={{ color: primaryColor, fontWeight: '700', fontSize: 12 }}>Tap to Retry</ThemedText>
                    </TouchableOpacity>}
                </View>
            ) : filteredActivities.length === 0 ? (
                <View style={styles.emptyState}>
                    <IconSymbol name="tray.fill" size={24} color={secondaryText} />
                    <ThemedText style={[styles.emptyText, { color: secondaryText }]}>
                        No {activeFilter === 'all' ? 'activity' : activeFilter} logs found for {selectedOption.label.toLowerCase()}.
                    </ThemedText>
                </View>
            ) : (
                <View style={styles.feedList}>
                    {filteredActivities.map(item => (
                        <TouchableOpacity
                            key={item.type + ':' + item.id}
                            style={[
                                styles.feedCard,
                                { backgroundColor: isDark ? '#141414' : '#FAFAFA', borderColor },
                            ]}
                            onPress={() => handleItemPress(item)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.iconBadge, { backgroundColor: item.badgeColor + '20' }]}>
                                <IconSymbol name={item.icon} size={16} color={item.badgeColor} />
                            </View>

                            <View style={styles.cardContent}>
                                <View style={styles.cardHeaderRow}>
                                    <ThemedText style={styles.itemTitle} numberOfLines={2}>
                                        {item.title}
                                    </ThemedText>
                                    <ThemedText style={[styles.dateText, { color: secondaryText }]}>
                                        {item.dateLabel}
                                    </ThemedText>
                                </View>

                                <ThemedText style={[styles.itemSub, { color: secondaryText }]} numberOfLines={1}>
                                    {item.subtitle}
                                </ThemedText>

                                {item.detail && (
                                    <ThemedText style={[styles.itemDetail, { color: primaryColor }]}>
                                        {item.detail}
                                    </ThemedText>
                                )}
                            </View>

                            <IconSymbol name="chevron.right" size={12} color={secondaryText} />
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        borderWidth: 1,
        padding: 16,
        marginTop: 16,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    titleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flexWrap: 'wrap',
        flex: 1,
    },
    titleText: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    dateDropdownBtn: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    dateDropdownText: {
        fontSize: 11,
        fontWeight: '700',
    },
    refreshBtn: {
        padding: 8,
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabStripOuterWrapper: {
        width: '100%',
        marginBottom: 12,
    },
    tabStripScrollContent: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 2,
        paddingHorizontal: 4,
        borderBottomWidth: 1,
        minWidth: '100%',
    },
    tabStripItem: {
        minWidth: 44, minHeight: 44, borderBottomWidth: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        paddingVertical: 4,
        paddingHorizontal: 4,
    },
    tabStripText: {
        fontSize: 11.5,
    },
    leanMatrixContainer: {
        padding: 10,
        borderRadius: 14,
        borderWidth: 1,
        marginBottom: 12,
        gap: 8,
    },
    leanMatrixHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    leanMatrixTitle: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    leanMatrixSub: {
        fontSize: 10,
        fontWeight: '500',
    },
    leanMatrixRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        width: '100%',
    },
    leanCell: {
        flex: 1,
        height: 12,
        borderRadius: 3,
    },
    emptyState: {
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    emptyText: {
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    retryBtn: {
        minHeight: 44, justifyContent: 'center',
        marginTop: 4,
        paddingVertical: 6,
        paddingHorizontal: 12,
    },
    feedList: {
        gap: 8,
    },
    feedCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        gap: 12,
        minHeight: 54,
    },
    iconBadge: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardContent: {
        flex: 1,
        gap: 2,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemTitle: {
        fontSize: 14,
        fontWeight: '700',
        flex: 1,
        marginRight: 8,
    },
    dateText: {
        fontSize: 11,
        fontWeight: '500',
    },
    itemSub: {
        fontSize: 12,
    },
    itemDetail: {
        fontSize: 11,
        fontWeight: '700',
        marginTop: 2,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 340,
        borderRadius: 20,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 4,
    },
    modalTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    dateOptionRow: {
        minHeight: 44,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 8,
    },
    dateOptionText: {
        fontSize: 13,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 10,
        marginVertical: 12,
    },
    statBox: {
        flex: 1,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        gap: 4,
    },
    statIconCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 2,
    },
    statVal: {
        fontSize: 16,
        fontWeight: '900',
    },
    statLbl: {
        fontSize: 10,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
});
