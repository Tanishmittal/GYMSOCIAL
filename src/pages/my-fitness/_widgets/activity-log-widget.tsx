import { useLocalDay } from '@/hooks/use-local-day';
import { localDateKey as toLocalIso, localDayBounds } from '@/utils/date';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { HeatmapDay } from '../useMyFitnessPage';

export type ActivityFilterCategory = 'all' | 'workout' | 'nutrition' | 'water' | 'weight' | 'pr';

export interface ActivityItem {
    id: string;
    type: 'workout' | 'nutrition' | 'water' | 'weight' | 'pr';
    title: string;
    subtitle: string;
    detail?: string;
    timestamp: string;
    dateLabel: string;
    icon: string;
    badgeColor: string;
    rawItem?: Record<string, unknown>;
}

export interface HistoricalTrendData {
    workouts: { dateLabel: string; timestamp: string; volume: number; duration: number }[];
    nutrition: { dateLabel: string; dateIso: string; calories: number }[];
    water: { dateLabel: string; dateIso: string; waterMl: number }[];
    weight: { dateLabel: string; timestamp: string; weightKg: number }[];
    prs: { dateLabel: string; exercise: string; value: string; timestamp: string }[];
}

interface ActivityLogWidgetProps {
    userId?: string;
    heatmap?: HeatmapDay[];
    onSelectWorkoutHistory?: () => void;
}

// ==========================================
// CATEGORY TREND CHART OVER TIME
// ==========================================
function CategoryTrendChart({
    filter,
    trendData,
    primaryColor,
    secondaryText,
    borderColor,
    isDark,
}: {
    filter: ActivityFilterCategory;
    trendData: HistoricalTrendData;
    primaryColor: string;
    secondaryText: string;
    borderColor: string;
    isDark: boolean;
}) {
    const chartHeight = 120;
    const chartWidth = 310;

    // Rule 1: No chart for 'all'
    if (filter === 'all') return null;

    // Helper: Single-point / empty onboarding view
    const renderOnboardingState = (categoryLabel: string) => (
        <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 6 }}>
                <IconSymbol name="chart.line.uptrend.xyaxis" size={22} color={primaryColor} />
                <ThemedText style={[styles.chartSubText, { color: secondaryText }]}>
                    Log 2+ {categoryLabel} entries to unlock your progress curve.
                </ThemedText>
            </View>
        </View>
    );

    // ------------------------------------------
    // 1. WORKOUTS CHART (Volume over past sessions)
    // ------------------------------------------
    if (filter === 'workout') {
        const rawItems = trendData.workouts;
        if (!rawItems || rawItems.length === 0) return renderOnboardingState('workout');
        if (rawItems.length < 2) return renderOnboardingState('workout');

        // Fix #1: Slice to last 7 sessions to prevent X-axis label collision
        const items = rawItems.slice(-7);
        const dataValues = items.map((w) => w.volume || 0);
        const maxVal = Math.max(...dataValues, 500);

        const points = dataValues.map((val, idx) => {
            const x = (idx / Math.max(items.length - 1, 1)) * (chartWidth - 65) + 30;
            const y = chartHeight - 22 - (val / maxVal) * (chartHeight - 45);
            return { x, y, val, label: items[idx].dateLabel };
        });

        const pathD = points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');
        const areaD = pathD ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - 20} L ${points[0].x} ${chartHeight - 20} Z` : '';
        const avgVol = Math.round(dataValues.reduce((a, b) => a + b, 0) / dataValues.length);
        const maxPointIdx = dataValues.indexOf(Math.max(...dataValues));

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {/* Fix #8 & #9: Subtitle note + Actionable header */}
                <View style={styles.chartHeaderBlock}>
                    <View style={styles.chartTitleRow}>
                        <View style={[styles.chartBadgePill, { backgroundColor: primaryColor + '18' }]}>
                            <IconSymbol name="figure.run" size={12} color={primaryColor} />
                            <ThemedText style={[styles.chartBadgeText, { color: primaryColor }]}>VOLUME PROGRESSION</ThemedText>
                        </View>

                        <View style={[styles.chartStatHighlight, { backgroundColor: primaryColor + '18' }]}>
                            <ThemedText style={[styles.chartStatHighlightText, { color: primaryColor }]}>
                                {avgVol.toLocaleString()} kg avg
                            </ThemedText>
                        </View>
                    </View>

                    <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>
                        Trend View • Last {items.length} Sessions (Volume in kg)
                    </ThemedText>
                </View>

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    <Defs>
                        <LinearGradient id="workoutGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={primaryColor} stopOpacity="0.35" />
                            <Stop offset="100%" stopColor={primaryColor} stopOpacity="0.0" />
                        </LinearGradient>
                    </Defs>

                    {/* Fix #2: Y-Axis Reference Guidelines */}
                    <Line x1="20" y1="18" x2={chartWidth - 10} y2="18" stroke={borderColor} strokeDasharray="3 3" />
                    <SvgText x={chartWidth - 55} y="14" fill={secondaryText} fontSize="8" fontWeight="bold">
                        Max {maxVal > 1000 ? `${(maxVal / 1000).toFixed(1)}k` : maxVal} kg
                    </SvgText>

                    <Line x1="20" y1={chartHeight - 20} x2={chartWidth - 10} y2={chartHeight - 20} stroke={borderColor} strokeDasharray="3 3" />

                    {/* Gradient Fill & Trend Line */}
                    {areaD ? <Path d={areaD} fill="url(#workoutGrad)" /> : null}
                    {pathD ? <Path d={pathD} fill="none" stroke={primaryColor} strokeWidth="2.5" /> : null}

                    {/* Nodes & Labels */}
                    {points.map((p, i) => (
                        <React.Fragment key={i}>
                            <Circle cx={p.x} cy={p.y} r="3.5" fill={cardBgColor(isDark)} stroke={primaryColor} strokeWidth="2" />
                            {/* Peak Point Reference Label */}
                            {i === maxPointIdx && p.val > 0 && (
                                <SvgText x={p.x} y={p.y - 7} fill={primaryColor} fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {p.val > 1000 ? `${(p.val / 1000).toFixed(1)}k` : p.val}
                                </SvgText>
                            )}
                            <SvgText x={p.x} y={chartHeight - 6} fill={secondaryText} fontSize="8" textAnchor="middle">
                                {p.label}
                            </SvgText>
                        </React.Fragment>
                    ))}
                </Svg>
            </View>
        );
    }

    // ------------------------------------------
    // 2. NUTRITION CHART (Daily Calorie Totals over time)
    // ------------------------------------------
    if (filter === 'nutrition') {
        const rawItems = trendData.nutrition;
        if (!rawItems || rawItems.length === 0) return renderOnboardingState('nutrition');

        // Fix #1: Limit to last 7 days
        const items = rawItems.slice(-7);
        const calTarget = 2000;
        const maxCal = Math.max(...items.map((i) => i.calories), calTarget + 400);
        const totalCalories = items.reduce((acc, i) => acc + i.calories, 0);
        const avgCalories = Math.round(totalCalories / items.length);

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                <View style={styles.chartHeaderBlock}>
                    <View style={styles.chartTitleRow}>
                        <View style={[styles.chartBadgePill, { backgroundColor: '#12B76A18' }]}>
                            <IconSymbol name="fork.knife" size={12} color="#12B76A" />
                            <ThemedText style={[styles.chartBadgeText, { color: '#12B76A' }]}>DAILY CALORIES</ThemedText>
                        </View>

                        <View style={[styles.chartStatHighlight, { backgroundColor: '#12B76A18' }]}>
                            <ThemedText style={[styles.chartStatHighlightText, { color: '#12B76A' }]}>
                                {avgCalories} kcal avg
                            </ThemedText>
                        </View>
                    </View>

                    <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>
                        Trend View • Last 7 Days (Target: {calTarget.toLocaleString()} kcal)
                    </ThemedText>
                </View>

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    {/* Dynamic Target Threshold Line */}
                    {(() => {
                        const targetY = chartHeight - 20 - (calTarget / maxCal) * (chartHeight - 35);
                        return (
                            <>
                                <Line x1="10" y1={targetY} x2={chartWidth - 10} y2={targetY} stroke="#12B76A" strokeDasharray="4 4" strokeWidth="1" />
                                <SvgText x={chartWidth - 45} y={targetY - 4} fill="#12B76A" fontSize="9" fontWeight="bold">
                                    {calTarget} kcal
                                </SvgText>
                            </>
                        );
                    })()}

                    {/* Fix #6: Distinct Bar Colors (Under = Blue/Neutral, Target = Green, Over = Warning) */}
                    {items.map((item, idx) => {
                        const barH = Math.max(4, (item.calories / maxCal) * (chartHeight - 35));
                        const x = (idx / Math.max(items.length - 1, 1)) * (chartWidth - 60) + 25;
                        const y = chartHeight - 20 - barH;

                        let barColor = '#2E90FA'; // Standard on-track blue
                        if (item.calories >= calTarget * 0.85 && item.calories <= calTarget * 1.15) {
                            barColor = '#12B76A'; // Perfect goal hit green
                        } else if (item.calories > calTarget * 1.15) {
                            barColor = '#F04438'; // Surplus warning red/coral
                        }

                        return (
                            <React.Fragment key={item.dateIso}>
                                <Rect
                                    x={x - 8}
                                    y={y}
                                    width="16"
                                    height={barH}
                                    rx="4"
                                    fill={barColor}
                                />
                                <SvgText x={x} y={chartHeight - 6} fill={secondaryText} fontSize="8" textAnchor="middle">
                                    {item.dateLabel}
                                </SvgText>
                            </React.Fragment>
                        );
                    })}
                </Svg>
            </View>
        );
    }

    // ------------------------------------------
    // 3. WATER CHART (Daily Hydration over time)
    // ------------------------------------------
    if (filter === 'water') {
        const rawItems = trendData.water;
        if (!rawItems || rawItems.length === 0) return renderOnboardingState('water');

        const items = rawItems.slice(-7);
        const waterGoal = 3000;
        const maxWater = Math.max(...items.map((i) => i.waterMl), waterGoal + 500);
        const totalMl = items.reduce((acc, i) => acc + i.waterMl, 0);
        const avgMl = Math.round(totalMl / items.length);

        // Fix #3: Compute dynamic Water Goal Y coordinate matching Nutrition formula
        const goalY = chartHeight - 20 - (waterGoal / maxWater) * (chartHeight - 35);

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                <View style={styles.chartHeaderBlock}>
                    <View style={styles.chartTitleRow}>
                        <View style={[styles.chartBadgePill, { backgroundColor: '#2E90FA18' }]}>
                            <IconSymbol name="drop.fill" size={12} color="#2E90FA" />
                            <ThemedText style={[styles.chartBadgeText, { color: '#2E90FA' }]}>HYDRATION TREND</ThemedText>
                        </View>

                        <View style={[styles.chartStatHighlight, { backgroundColor: '#2E90FA18' }]}>
                            <ThemedText style={[styles.chartStatHighlightText, { color: '#2E90FA' }]}>
                                {avgMl.toLocaleString()} ml avg
                            </ThemedText>
                        </View>
                    </View>

                    <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>
                        Trend View • Last 7 Days (Goal: 3.0 L)
                    </ThemedText>
                </View>

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    <Defs>
                        <LinearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor="#2E90FA" />
                            <Stop offset="100%" stopColor="#1570EF" />
                        </LinearGradient>
                    </Defs>

                    {/* Dynamic Goal Line */}
                    <Line x1="10" y1={goalY} x2={chartWidth - 10} y2={goalY} stroke="#2E90FA" strokeDasharray="3 3" />
                    <SvgText x={chartWidth - 55} y={goalY - 4} fill="#2E90FA" fontSize="9" fontWeight="bold">
                        Goal 3.0 L
                    </SvgText>

                    {items.map((item, idx) => {
                        const barH = Math.max(4, (item.waterMl / maxWater) * (chartHeight - 35));
                        const x = (idx / Math.max(items.length - 1, 1)) * (chartWidth - 60) + 25;
                        const y = chartHeight - 20 - barH;

                        return (
                            <React.Fragment key={item.dateIso}>
                                <Rect
                                    x={x - 10}
                                    y={y}
                                    width="20"
                                    height={barH}
                                    rx="5"
                                    fill="url(#waterGrad)"
                                />
                                <SvgText x={x} y={chartHeight - 6} fill={secondaryText} fontSize="8" textAnchor="middle">
                                    {item.dateLabel}
                                </SvgText>
                            </React.Fragment>
                        );
                    })}
                </Svg>
            </View>
        );
    }

    // ------------------------------------------
    // 4. WEIGH-IN CHART (Body Weight Progression Curve over history)
    // ------------------------------------------
    if (filter === 'weight') {
        const rawItems = trendData.weight;
        if (!rawItems || rawItems.length === 0) return renderOnboardingState('body weight');
        if (rawItems.length < 2) return renderOnboardingState('body weight');

        // Fix #1: Slice to last 7 weigh-ins to prevent label overlap
        const items = rawItems.slice(-7);
        const weights = items.map((i) => i.weightKg);
        const minW = Math.floor(Math.min(...weights) - 1);
        const maxW = Math.ceil(Math.max(...weights) + 1);
        const delta = (weights[weights.length - 1] - weights[0]).toFixed(1);

        const points = weights.map((val, idx) => {
            const x = (idx / Math.max(weights.length - 1, 1)) * (chartWidth - 60) + 30;
            const y = chartHeight - 25 - ((val - minW) / Math.max(maxW - minW, 1)) * (chartHeight - 45);
            return { x, y, val, label: items[idx].dateLabel };
        });

        const pathD = points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                <View style={styles.chartHeaderBlock}>
                    <View style={styles.chartTitleRow}>
                        <View style={[styles.chartBadgePill, { backgroundColor: '#00C7BE18' }]}>
                            <IconSymbol name="scalemass.fill" size={12} color="#00C7BE" />
                            <ThemedText style={[styles.chartBadgeText, { color: '#00C7BE' }]}>WEIGHT PROGRESSION</ThemedText>
                        </View>

                        {/* Fix #5: Neutral / Goal-Aware Delta Badge */}
                        <View style={[styles.chartStatHighlight, { backgroundColor: '#00C7BE18' }]}>
                            <ThemedText style={[styles.chartStatHighlightText, { color: '#00C7BE' }]}>
                                {Number(delta) > 0 ? `+${delta}` : delta} kg overall
                            </ThemedText>
                        </View>
                    </View>

                    <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>
                        Trend View • Last {items.length} Weigh-Ins
                    </ThemedText>
                </View>

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    {/* Fix #2: Max/Min Weight Y-Axis Guidelines */}
                    <Line x1="20" y1="18" x2={chartWidth - 10} y2="18" stroke={borderColor} strokeDasharray="3 3" />
                    <SvgText x={chartWidth - 55} y="14" fill={secondaryText} fontSize="8" fontWeight="bold">
                        Max {maxW} kg
                    </SvgText>

                    {pathD ? <Path d={pathD} fill="none" stroke="#00C7BE" strokeWidth="2.5" /> : null}

                    {points.map((p, i) => (
                        <React.Fragment key={i}>
                            <Circle cx={p.x} cy={p.y} r="3.5" fill={cardBgColor(isDark)} stroke="#00C7BE" strokeWidth="2" />
                            {/* Point Label on First and Last Entries */}
                            {(i === 0 || i === points.length - 1) && (
                                <SvgText x={p.x} y={p.y - 7} fill="#00C7BE" fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {p.val}kg
                                </SvgText>
                            )}
                            <SvgText x={p.x} y={chartHeight - 6} fill={secondaryText} fontSize="8" textAnchor="middle">
                                {p.label}
                            </SvgText>
                        </React.Fragment>
                    ))}
                </Svg>
            </View>
        );
    }

    // ------------------------------------------
    // 5. PR CHART (PR Milestone Timeline)
    // ------------------------------------------
    if (filter === 'pr') {
        const rawItems = trendData.prs;
        if (!rawItems || rawItems.length === 0) return renderOnboardingState('PR');

        // Fix #1: Limit to last 6 PRs to prevent label collision
        const items = rawItems.slice(-6);
        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                <View style={styles.chartHeaderBlock}>
                    <View style={styles.chartTitleRow}>
                        <View style={[styles.chartBadgePill, { backgroundColor: '#FDB02218' }]}>
                            <IconSymbol name="medal.fill" size={12} color="#FDB022" />
                            <ThemedText style={[styles.chartBadgeText, { color: '#FDB022' }]}>PR MILESTONES</ThemedText>
                        </View>

                        <View style={[styles.chartStatHighlight, { backgroundColor: '#FDB02218' }]}>
                            <ThemedText style={[styles.chartStatHighlightText, { color: '#FDB022' }]}>
                                {items.length} PRs Achieved
                            </ThemedText>
                        </View>
                    </View>

                    <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>
                        Trend View • Milestone Timeline
                    </ThemedText>
                </View>

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    <Line x1="15" y1={chartHeight / 2 - 5} x2={chartWidth - 15} y2={chartHeight / 2 - 5} stroke="#FDB022" strokeDasharray="3 3" />
                    {items.map((pr, idx, arr) => {
                        const x = (idx / Math.max(arr.length - 1, 1)) * (chartWidth - 60) + 30;
                        const cleanExercise = pr.exercise.length > 10 ? pr.exercise.substring(0, 8) + '…' : pr.exercise;
                        return (
                            <React.Fragment key={idx}>
                                <Circle cx={x} cy={chartHeight / 2 - 5} r="5.5" fill="#FDB022" />
                                <SvgText x={x} y={chartHeight / 2 - 14} fill="#FDB022" fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {cleanExercise}
                                </SvgText>
                                {/* Fix #7: Include PR Value + Date Label below node */}
                                <SvgText x={x} y={chartHeight / 2 + 12} fill={secondaryText} fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {pr.value}
                                </SvgText>
                                <SvgText x={x} y={chartHeight / 2 + 22} fill={secondaryText} fontSize="7" textAnchor="middle">
                                    {pr.dateLabel}
                                </SvgText>
                            </React.Fragment>
                        );
                    })}
                </Svg>
            </View>
        );
    }

    return null;
}

function getHeatmapColor(score: number, isDark: boolean, primaryColor: string) {
    if (score === 0) return isDark ? '#262626' : '#EAECF0';
    if (score === 1) return isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.18)';
    if (score === 2) return isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)';
    return primaryColor;
}

function cardBgColor(isDark: boolean) {
    return isDark ? '#1C1C1E' : '#FFFFFF';
}

export function ActivityLogWidget({ userId, heatmap: heatmapProp, onSelectWorkoutHistory }: ActivityLogWidgetProps) {
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const [activeFilter, setActiveFilter] = useState<ActivityFilterCategory>('all');
    const [activities, setActivities] = useState<ActivityItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [workoutStats, setWorkoutStats] = useState({ workouts: 0, volume: 0, hours: 0 });
    const [fetchedHeatmap, setFetchedHeatmap] = useState<HeatmapDay[]>([]);

    // Historical Trend Data state for Category Trend Charts
    const [trendData, setTrendData] = useState<HistoricalTrendData>({
        workouts: [],
        nutrition: [],
        water: [],
        weight: [],
        prs: [],
    });

    // Date Filtering State (defaults to 'today')
    const [selectedDateKey, setSelectedDateKey] = useState<string>('today');
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

    const localDay = useLocalDay();

    // Generate recent dates for dropdown
    const dateOptions = useMemo(() => {
        const list: { key: string; label: string; isoDate: string }[] = [];
        const now = new Date(localDay + 'T12:00:00');

        const todayIso = toLocalIso(now);
        list.push({ key: 'today', label: 'Today', isoDate: todayIso });

        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        list.push({ key: 'yesterday', label: 'Yesterday', isoDate: toLocalIso(yesterday) });

        // Add past 5 days
        for (let i = 2; i <= 6; i++) {
            const pastDate = new Date(now);
            pastDate.setDate(pastDate.getDate() - i);
            const iso = toLocalIso(pastDate);
            const label = pastDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            list.push({ key: iso, label, isoDate: iso });
        }

        list.push({ key: 'all', label: 'All History', isoDate: '' });
        return list;
    }, [localDay]);

    const selectedOption = useMemo(() => {
        return dateOptions.find((opt) => opt.key === selectedDateKey) || dateOptions[0];
    }, [dateOptions, selectedDateKey]);

    const loadActivityFeed = async (isManualRefresh = false) => {
        if (!userId) return;
        if (isManualRefresh) setIsRefreshing(true);
        else setLoading(true);
        setError(null);

        try {
            const isAllMode = selectedOption.key === 'all';
            const targetIso = isAllMode ? '' : selectedOption.isoDate;
            const todayIso = dateOptions[0].isoDate;

            // 1. Fetch main feeds in parallel (Single query per domain)
            const [workoutsRes, mealsRes, weightRes, prsRes, metricsRes, statsRes, heatmapRes] = await Promise.all([
                FitnessService.getHistory(userId, 50),
                NutritionService.getDailyLogs(userId, isAllMode ? '' : targetIso),
                FitnessService.getBodyWeightHistory(userId),
                ProfileService.getUserPRs(userId),
                NutritionService.getDailyMetrics(userId, isAllMode ? '' : targetIso),
                FitnessService.getWorkoutStats(userId),
                !heatmapProp ? FitnessService.getActivityHeatmap(userId, 28) : Promise.resolve(null),
            ]);

            if (statsRes?.data) {
                setWorkoutStats(statsRes.data);
            }
            if (heatmapRes?.data) {
                setFetchedHeatmap(heatmapRes.data as HeatmapDay[]);
            }

            // 2. LAZY TREND DATA FETCHING (Only when category chart is visible)
            if (activeFilter !== 'all') {
                const historicalWorkouts = (workoutsRes.data || [])
                    .slice()
                    .reverse()
                    .map((w: any) => {
                        const ts = w.started_at || w.created_at;
                        const dateObj = new Date(ts);
                        const dateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        let volume = 0;
                        w.exercises?.forEach((ex: any) => {
                            ex.sets?.forEach((s: any) => {
                                volume += (s.weight || 0) * (s.reps || 0);
                            });
                        });
                        const duration = parseInt(String(w.duration || '45'), 10) || 45;
                        return { dateLabel, timestamp: ts, volume, duration };
                    });

                const historicalWeight = (weightRes.data || []).map((wt: any) => {
                    const dateObj = new Date(wt.logged_at);
                    const dateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    return { dateLabel, timestamp: wt.logged_at, weightKg: wt.weight_kg };
                });

                // Batch ranged queries over past 7 days (2 HTTP calls instead of 14!)
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
                const sevenDaysIso = toLocalIso(sevenDaysAgo);

                const [rangedLogsRes, rangedMetricsRes] = await Promise.all([
                    NutritionService.getNutritionLogsRange(userId, localDayBounds(sevenDaysIso).start),
                    NutritionService.getMetricsRange(userId, sevenDaysIso),
                ]);

                // Group ranged logs by day in-memory
                const last7Days: string[] = [];
                for (let i = 6; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    last7Days.push(toLocalIso(d));
                }

                const calsByDay: Record<string, number> = {};
                (rangedLogsRes.data || []).forEach((m) => {
                    const dayKey = toLocalIso(m.logged_at);
                    calsByDay[dayKey] = (calsByDay[dayKey] || 0) + (m.calories || 0);
                });

                const waterByDay: Record<string, number> = {};
                (rangedMetricsRes.data || []).forEach((met) => {
                    waterByDay[met.log_date] = met.water_intake || 0;
                });

                const historicalNutrition = last7Days.map((dateIso) => {
                    const d = new Date(dateIso + 'T12:00:00.000');
                    const dateLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
                    return { dateLabel, dateIso, calories: calsByDay[dateIso] || 0 };
                });

                const historicalWater = last7Days.map((dateIso) => {
                    const d = new Date(dateIso + 'T12:00:00.000');
                    const dateLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
                    return { dateLabel, dateIso, waterMl: waterByDay[dateIso] || 0 };
                });

                const historicalPRs = (prsRes.data || []).map((pr: any) => ({
                    dateLabel: pr.date || 'PR',
                    exercise: pr.exercise,
                    value: `${pr.value} ${pr.unit || 'kg'}`,
                    timestamp: pr.created_at || (pr.date ? new Date(pr.date).toISOString() : new Date().toISOString()),
                }));

                setTrendData({
                    workouts: historicalWorkouts,
                    nutrition: historicalNutrition,
                    water: historicalWater,
                    weight: historicalWeight,
                    prs: historicalPRs,
                });
            }

            // 3. CONSTRUCT COMBINED ACTIVITY FEED
            const combined: ActivityItem[] = [];

            // 1. Workouts
            if (workoutsRes.data) {
                workoutsRes.data.forEach((w: any) => {
                    const ts = w.started_at || w.created_at;
                    const logDateStr = toLocalIso(ts);

                    if (!isAllMode && targetIso && logDateStr !== targetIso) {
                        return;
                    }

                    const dateObj = new Date(ts);
                    const formattedDate = dateObj.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    });
                    const setsCount = w.exercises?.reduce((acc: number, ex: any) => acc + (ex.sets?.length || 0), 0) || (w.sets?.length || 0);
                    combined.push({
                        id: `workout-${w.id}`,
                        type: 'workout',
                        title: w.title || 'Workout Session',
                        subtitle: `${w.workout_type || 'Strength'} • ${w.duration || '45 mins'} • ${setsCount} sets`,
                        detail: w.calories_burned ? `${w.calories_burned} kcal burned` : undefined,
                        timestamp: ts,
                        dateLabel: formattedDate,
                        icon: 'figure.run',
                        badgeColor: primaryColor,
                        rawItem: w as unknown as Record<string, unknown>,
                    });
                });
            }

            // 2. Nutrition / Meals (Fully fixed for All History & Local Dates)
            if (mealsRes.data) {
                mealsRes.data.forEach((m: any) => {
                    const mealTs = m.logged_at || new Date().toISOString();
                    const logDateStr = toLocalIso(mealTs);
                    if (!isAllMode && targetIso && logDateStr !== targetIso) {
                        return;
                    }

                    const dateObj = new Date(mealTs);
                    const formattedDate = dateObj.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                    });
                    combined.push({
                        id: `meal-${m.id}`,
                        type: 'nutrition',
                        title: `${m.meal_type || 'Meal'}: ${m.name || 'Food Item'}`,
                        subtitle: `${m.calories} kcal • P: ${m.protein}g C: ${m.carbs}g F: ${m.fats}g`,
                        timestamp: mealTs,
                        dateLabel: formattedDate,
                        icon: 'fork.knife',
                        badgeColor: '#12B76A',
                        rawItem: m as unknown as Record<string, unknown>,
                    });
                });
            }

            // 3. Water / Hydration Log (Fully fixed for All History mode)
            if (Array.isArray(metricsRes.data)) {
                // All History returned an array of metrics records
                metricsRes.data.forEach((met: any) => {
                    if (met.water_intake > 0) {
                        const waterMl = met.water_intake;
                        const liters = (waterMl / 1000).toFixed(1);
                        const dateObj = new Date(`${met.log_date}T12:00:00.000`);
                        const dateLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        combined.push({
                            id: `water-${met.id || met.log_date}`,
                            type: 'water',
                            title: `Hydration: ${waterMl.toLocaleString()} ml logged`,
                            subtitle: `${liters} Liters Total • Daily Water Goal`,
                            timestamp: `${met.log_date}T12:00:00.000`,
                            dateLabel,
                            icon: 'drop.fill',
                            badgeColor: '#2E90FA',
                            rawItem: met as unknown as Record<string, unknown>,
                        });
                    }
                });
            } else if (metricsRes.data && (metricsRes.data as any).water_intake > 0) {
                // Single date selected
                const waterMl = (metricsRes.data as any).water_intake;
                const liters = (waterMl / 1000).toFixed(1);
                combined.push({
                    id: `water-${targetIso || 'today'}`,
                    type: 'water',
                    title: `Hydration: ${waterMl.toLocaleString()} ml logged`,
                    subtitle: `${liters} Liters Total • Daily Water Goal`,
                    timestamp: `${targetIso || todayIso}T12:00:00.000`,
                    dateLabel: selectedOption.label,
                    icon: 'drop.fill',
                    badgeColor: '#2E90FA',
                    rawItem: metricsRes.data as unknown as Record<string, unknown>,
                });
            }

            // 4. Body Weight Logs
            if (weightRes.data) {
                weightRes.data.forEach((wt: any) => {
                    const logDateStr = wt.logged_at ? toLocalIso(wt.logged_at) : '';
                    if (!isAllMode && targetIso && logDateStr !== targetIso) {
                        return;
                    }

                    const dateObj = new Date(wt.logged_at);
                    const formattedDate = dateObj.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                    });
                    const lbsVal = Math.round(wt.weight_kg * 2.20462);
                    combined.push({
                        id: `weight-${wt.id}`,
                        type: 'weight',
                        title: `Weigh-In: ${wt.weight_kg} kg (${lbsVal} lbs)`,
                        subtitle: 'Body Weight Progression Log',
                        timestamp: wt.logged_at,
                        dateLabel: formattedDate,
                        icon: 'scalemass.fill',
                        badgeColor: '#00C7BE',
                        rawItem: wt as unknown as Record<string, unknown>,
                    });
                });
            }

            // 5. Personal Records
            if (prsRes.data) {
                prsRes.data.forEach((pr: any, idx: number) => {
                    const prTs = pr.created_at || (pr.date ? new Date(pr.date).toISOString() : new Date().toISOString());
                    combined.push({
                        id: `pr-${pr.id || idx}`,
                        type: 'pr',
                        title: `NEW PR! ${pr.exercise}`,
                        subtitle: `${pr.value} ${pr.unit || 'kg'} • ${pr.date}`,
                        timestamp: prTs,
                        dateLabel: pr.date,
                        icon: 'medal.fill',
                        badgeColor: '#FDB022',
                        rawItem: pr as unknown as Record<string, unknown>,
                    });
                });
            }

            // Sort chronologically by timestamp descending
            combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            setActivities(combined);
        } catch (err: unknown) {
            console.error('Error loading activity feed:', err);
            setError('Failed to load activity feed');
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    const loadSelectedActivities = useEffectEvent(() => loadActivityFeed());

    const [focused, setFocused] = useState(true);
    useFocusEffect(
        useCallback(() => {
            setFocused(true);
            return () => setFocused(false);
        }, [])
    );
    useEffect(() => {
        if (!focused) return;
        const pendingLoad = setTimeout(() => {
            void loadSelectedActivities();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [userId, selectedDateKey, activeFilter, localDay, focused]);

    const filteredActivities = activities.filter((act) => {
        if (activeFilter === 'all') return true;
        return act.type === activeFilter;
    });

    const filterChips: { key: ActivityFilterCategory; label: string; icon: string }[] = [
        { key: 'all', label: 'All', icon: 'clock.fill' },
        { key: 'pr', label: 'PRs', icon: 'medal.fill' },
        { key: 'workout', label: 'Workout', icon: 'figure.run' },
        { key: 'nutrition', label: 'Food', icon: 'fork.knife' },
        { key: 'weight', label: 'Body', icon: 'scalemass.fill' },
        { key: 'water', label: 'Water', icon: 'drop.fill' },
    ];

    const handleItemPress = (item: ActivityItem) => {
        if (item.type === 'weight') {
            router.push({ pathname: '/record/[id]', params: { id: 'body-weight', name: 'Body Weight' } });
        } else if (item.type === 'nutrition' || item.type === 'water') {
            router.push({ pathname: '/log-nutrition', params: { date: toLocalIso(item.timestamp) } });
        } else if (item.type === 'workout' && onSelectWorkoutHistory) {
            onSelectWorkoutHistory();
        } else if (item.type === 'pr') {
            router.push({ pathname: '/record/[id]', params: { id: (item.rawItem?.id as string) || '1', name: (item.rawItem?.exercise as string) || 'Exercise' } });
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
                    onPress={() => loadActivityFeed(true)}
                    style={styles.refreshBtn}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    disabled={isRefreshing || loading}
                >
                    {isRefreshing ? (
                        <ActivityIndicator size="small" color={primaryColor} />
                    ) : (
                        <IconSymbol name="arrow.clockwise" size={14} color={secondaryText} />
                    )}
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
                            <TouchableOpacity onPress={() => setIsDatePickerOpen(false)} style={{ padding: 4 }}>
                                <IconSymbol name="xmark.circle.fill" size={20} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
                            {dateOptions.map((opt) => {
                                const isSelected = opt.key === selectedDateKey;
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

            {/* Horizontal Scrollable Folder-Style Tab Strip */}
            <View style={styles.tabStripOuterWrapper}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.tabStripScrollContent,
                        { borderBottomColor: isDark ? '#FFFFFF' : '#00000055' },
                    ]}
                >
                    {filterChips.map((chip) => {
                        const isActive = activeFilter === chip.key;
                        const strokeColor = isDark ? '#FFFFFF' : '#000000f4';
                        return (
                            <TouchableOpacity
                                key={chip.key}
                                style={[
                                    styles.tabStripItem,
                                    isActive
                                        ? {
                                            borderWidth: 1,
                                            borderBottomWidth: 0,
                                            borderColor: '#00000055',
                                            borderTopLeftRadius: 8,
                                            borderTopRightRadius: 8,
                                            backgroundColor: cardColor,
                                            marginBottom: -1,
                                        }
                                        : {
                                            backgroundColor: 'transparent',
                                        },
                                ]}
                                onPress={() => setActiveFilter(chip.key)}
                                activeOpacity={0.7}
                            >
                                <IconSymbol
                                    name={chip.icon as any}
                                    size={12}
                                    color={isActive ? strokeColor : secondaryText}
                                />
                                <ThemedText
                                    style={[
                                        styles.tabStripText,
                                        {
                                            color: isActive ? strokeColor : secondaryText,
                                            fontWeight: isActive ? '800' : '500',
                                        },
                                    ]}
                                >
                                    {chip.label}
                                </ThemedText>

                                {/* Outward concave bottom radii (fillets) for selected tab */}
                                {isActive && (
                                    <>
                                        <Svg
                                            width={8}
                                            height={8}
                                            viewBox="0 0 8 8"
                                            style={{ position: 'absolute', bottom: -1, left: -8, zIndex: 10 }}
                                        >
                                            <Path d="M 0 8 A 8 8 0 0 0 8 0 L 8 8 Z" fill={cardColor} />
                                            <Path d="M 0 8 A 8 8 0 0 0 8 0" stroke={'#00000055'} strokeWidth={1} fill="none" />
                                        </Svg>
                                        <Svg
                                            width={8}
                                            height={8}
                                            viewBox="0 0 8 8"
                                            style={{ position: 'absolute', bottom: -1, right: -8, zIndex: 10 }}
                                        >
                                            <Path d="M 0 0 A 8 8 0 0 0 8 8 L 0 8 Z" fill={cardColor} />
                                            <Path d="M 0 0 A 8 8 0 0 0 8 8" stroke={'#00000055'} strokeWidth={1} fill="none" />
                                        </Svg>
                                    </>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* LEAN 1-ROW CONSISTENCY MATRIX (Visible only on 'all' tab) */}
            {activeFilter === 'all' && !loading && !error && (
                <View style={[styles.leanMatrixContainer, { backgroundColor: isDark ? '#141414' : '#FAFAFA', borderColor }]}>
                    <View style={styles.leanMatrixHeader}>
                        <ThemedText style={[styles.leanMatrixTitle, { color: secondaryText }]}>
                            28-DAY CONSISTENCY
                        </ThemedText>
                        <ThemedText style={[styles.leanMatrixSub, { color: secondaryText }]}>
                            Habit Streak
                        </ThemedText>
                    </View>

                    <View style={styles.leanMatrixRow}>
                        {(() => {
                            const raw = heatmapProp || fetchedHeatmap || [];
                            const existingMap: Record<string, HeatmapDay> = {};
                            raw.forEach((d) => {
                                if (d && d.date) existingMap[d.date] = d;
                            });
                            const days: HeatmapDay[] = [];
                            const today = new Date();
                            for (let i = 27; i >= 0; i--) {
                                const d = new Date(today);
                                d.setDate(d.getDate() - i);
                                const dateStr = toLocalIso(d);
                                days.push(
                                    existingMap[dateStr] || {
                                        date: dateStr,
                                        workouts: false,
                                        nutrition: false,
                                        water: false,
                                        score: 0,
                                    }
                                );
                            }
                            return days.map((day, idx) => (
                                <View
                                    key={day.date || idx}
                                    style={[
                                        styles.leanCell,
                                        { backgroundColor: getHeatmapColor(day.score || 0, isDark, primaryColor) },
                                    ]}
                                />
                            ));
                        })()}
                    </View>
                </View>
            )}

            {/* PERFORMANCE OVERVIEW STATS ROW (Visible only on PR tab) */}
            {activeFilter === 'pr' && !loading && !error && (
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
            {activeFilter !== 'all' && !loading && !error && (
                <CategoryTrendChart
                    filter={activeFilter}
                    trendData={trendData}
                    primaryColor={primaryColor}
                    secondaryText={secondaryText}
                    borderColor={borderColor}
                    isDark={isDark}
                />
            )}

            {/* Feed List States */}
            {loading ? (
                <ActivityIndicator style={{ padding: 24 }} color={primaryColor} />
            ) : error ? (
                <View style={styles.emptyState}>
                    <IconSymbol name={"exclamationmark.triangle.fill" as any} size={24} color="#F04438" />
                    <ThemedText style={[styles.emptyText, { color: secondaryText }]}>{error}</ThemedText>
                    <TouchableOpacity onPress={() => loadActivityFeed(true)} style={styles.retryBtn}>
                        <ThemedText style={{ color: primaryColor, fontWeight: '700', fontSize: 12 }}>Tap to Retry</ThemedText>
                    </TouchableOpacity>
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
                    {filteredActivities.map((item, idx) => (
                        <TouchableOpacity
                            key={item.id || idx}
                            style={[
                                styles.feedCard,
                                { backgroundColor: isDark ? '#141414' : '#FAFAFA', borderColor },
                            ]}
                            onPress={() => handleItemPress(item)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.iconBadge, { backgroundColor: item.badgeColor + '20' }]}>
                                <IconSymbol name={item.icon as any} size={16} color={item.badgeColor} />
                            </View>

                            <View style={styles.cardContent}>
                                <View style={styles.cardHeaderRow}>
                                    <ThemedText style={styles.itemTitle} numberOfLines={1}>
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
        minWidth: 36,
        minHeight: 36,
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
    chartContainer: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 14,
        marginBottom: 12,
    },
    chartHeaderBlock: {
        gap: 6,
        marginBottom: 12,
    },
    chartTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    chartBadgePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    chartBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    chartStatHighlight: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    chartStatHighlightText: {
        fontSize: 11,
        fontWeight: '700',
    },
    chartSubtitleText: {
        fontSize: 11,
        fontWeight: '500',
    },
    chartSubText: {
        fontSize: 12,
        textAlign: 'center',
        paddingVertical: 12,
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
