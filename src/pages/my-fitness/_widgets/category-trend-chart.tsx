import { NUTRITION_DEFAULTS } from '@/constants/config';
import { IconSymbol, type IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { ActivityFilterCategory, chartX, HistoricalTrendData } from '../activity-data';

function cardBgColor(isDark: boolean) {
    return isDark ? '#1C1C1E' : '#FFFFFF';
}

export function CategoryTrendChart({
    filter,
    calTarget,
    trendData,
    primaryColor,
    secondaryText,
    borderColor,
    isDark,
}: {
    calTarget: number;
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

    const chartHeader = (icon: IconSymbolName, color: string, label: string, stat: React.ReactNode, caption: React.ReactNode) => (
        <View style={styles.chartHeaderBlock}>
            <View style={styles.chartTitleRow}>
                <View style={[styles.chartBadgePill, { backgroundColor: color + '18' }]}>
                    <IconSymbol name={icon} size={12} color={color} />
                    <ThemedText style={[styles.chartBadgeText, { color }]}>{label}</ThemedText>
                </View>
                <View style={[styles.chartStatHighlight, { backgroundColor: color + '18' }]}>
                    <ThemedText style={[styles.chartStatHighlightText, { color }]}>{stat}</ThemedText>
                </View>
            </View>
            <ThemedText style={[styles.chartSubtitleText, { color: secondaryText }]}>{caption}</ThemedText>
        </View>
    );

    const renderOnboardingState = (categoryLabel: string) => (
        <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 6 }}>
                <IconSymbol name="chart.line.uptrend.xyaxis" size={22} color={primaryColor} />
                <ThemedText style={[styles.chartSubText, { color: secondaryText }]}>
                    {{ nutrition: 'Log a meal to see your weekly calorie trend.', water: 'Log water to see your weekly hydration trend.',
                        PR: 'Your first personal best will appear here.' }[categoryLabel] ?? 'Log at least two ' + categoryLabel + ' entries to see your trend.'}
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

        const items = rawItems.slice(-7);
        const dataValues = items.map((w) => w.volume || 0);
        const maxVal = Math.max(...dataValues, 500);

        const points = dataValues.map((val, idx) => {
            const x = chartX(idx, items.length, chartWidth);
            const y = chartHeight - 22 - (val / maxVal) * (chartHeight - 45);
            return { x, y, val, label: items[idx].dateLabel };
        });

        const pathD = points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');
        const areaD = pathD ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - 20} L ${points[0].x} ${chartHeight - 20} Z` : '';
        const avgVol = Math.round(dataValues.reduce((a, b) => a + b, 0) / dataValues.length);
        const maxPointIdx = dataValues.indexOf(Math.max(...dataValues));

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {chartHeader('figure.run', primaryColor, 'VOLUME PROGRESSION',
                    <>{avgVol.toLocaleString()} kg avg</>, <>Trend View • Last {items.length} Sessions (Volume in kg)</>)}

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    <Defs>
                        <LinearGradient id="workoutGrad" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0%" stopColor={primaryColor} stopOpacity="0.35" />
                            <Stop offset="100%" stopColor={primaryColor} stopOpacity="0.0" />
                        </LinearGradient>
                    </Defs>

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

        const items = rawItems.slice(-7);
        const maxCal = Math.max(...items.map((i) => i.calories), calTarget + 400);
        const totalCalories = items.reduce((acc, i) => acc + i.calories, 0);
        const avgCalories = Math.round(totalCalories / items.length);

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {chartHeader('fork.knife', '#12B76A', 'DAILY CALORIES',
                    <>{avgCalories} kcal avg</>, <>Trend View • Last 7 Days (Target: {calTarget.toLocaleString()} kcal)</>)}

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

                    {items.map((item, idx) => {
                        const barH = Math.max(0, (item.calories / maxCal) * (chartHeight - 35));
                        const x = chartX(idx, items.length, chartWidth);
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
        const waterGoal = NUTRITION_DEFAULTS.waterGoalMl;
        const maxWater = Math.max(...items.map((i) => i.waterMl), waterGoal + 500);
        const totalMl = items.reduce((acc, i) => acc + i.waterMl, 0);
        const avgMl = Math.round(totalMl / items.length);

        const goalY = chartHeight - 20 - (waterGoal / maxWater) * (chartHeight - 35);

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {chartHeader('drop.fill', '#2E90FA', 'HYDRATION TREND',
                    <>{avgMl.toLocaleString()} ml avg</>, <>Trend View • Last 7 Days (Goal: {(waterGoal / 1000).toFixed(1)} L)</>)}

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
                        Goal {(waterGoal / 1000).toFixed(1)} L
                    </SvgText>

                    {items.map((item, idx) => {
                        const barH = Math.max(0, (item.waterMl / maxWater) * (chartHeight - 35));
                        const x = chartX(idx, items.length, chartWidth);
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

        const items = rawItems.slice(-7);
        const weights = items.map((i) => i.weightKg);
        const minW = Math.floor(Math.min(...weights) - 1);
        const maxW = Math.ceil(Math.max(...weights) + 1);
        const delta = (weights[weights.length - 1] - weights[0]).toFixed(1);

        const points = weights.map((val, idx) => {
            const x = chartX(idx, weights.length, chartWidth);
            const y = chartHeight - 25 - ((val - minW) / Math.max(maxW - minW, 1)) * (chartHeight - 45);
            return { x, y, val, label: items[idx].dateLabel };
        });

        const pathD = points.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');

        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {chartHeader('scalemass.fill', '#00C7BE', 'WEIGHT PROGRESSION',
                    <>{Number(delta) > 0 ? `+${delta}` : delta} kg overall</>, <>Trend View • Last {items.length} Weigh-Ins</>)}

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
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

        const items = rawItems.slice(0, 6).reverse();
        return (
            <View style={[styles.chartContainer, { borderColor, backgroundColor: isDark ? '#121212' : '#F9FAFB' }]}>
                {chartHeader('medal.fill', '#FDB022', 'PR MILESTONES',
                    <>{items.length} {items.length === 1 ? 'record' : 'records'}</>, <>Trend View • Milestone Timeline</>)}

                <Svg height={chartHeight} width="100%" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
                    <Line x1="15" y1={chartHeight / 2 - 5} x2={chartWidth - 15} y2={chartHeight / 2 - 5} stroke="#FDB022" strokeDasharray="3 3" />
                    {items.map((pr, idx, arr) => {
                        const x = chartX(idx, arr.length, chartWidth);
                        const cleanExercise = pr.exercise.length > 10 ? pr.exercise.substring(0, 8) + '…' : pr.exercise;
                        return (
                            <React.Fragment key={idx}>
                                <Circle cx={x} cy={chartHeight / 2 - 5} r="5.5" fill="#FDB022" />
                                <SvgText x={x} y={chartHeight / 2 - 14} fill="#FDB022" fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {cleanExercise}
                                </SvgText>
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

const styles = StyleSheet.create({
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
        flexWrap: 'wrap', gap: 4,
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
});
