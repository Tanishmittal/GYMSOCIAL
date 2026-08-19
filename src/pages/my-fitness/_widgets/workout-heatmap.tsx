import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, useColorScheme, View } from 'react-native';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface WorkoutHeatmapProps {
    userId?: string;
}

export function WorkoutHeatmap({ userId }: WorkoutHeatmapProps) {
    const [heatmapData, setHeatmapData] = useState<number[][]>([]);
    const [loading, setLoading] = useState(true);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');

    useEffect(() => {
        const buildEmptyGrid = () => {
            const grid: number[][] = [];
            for (let w = 15; w >= 0; w--) {
                grid.push([0, 0, 0, 0, 0, 0, 0]);
            }
            return grid;
        };

        if (!userId) {
            setHeatmapData(buildEmptyGrid());
            setLoading(false);
            return;
        }

        const loadHeatmap = async () => {
            setLoading(true);
            try {
                const { data } = await FitnessService.getHeatmapData(userId);
                const grid: number[][] = [];
                const now = new Date();

                for (let w = 15; w >= 0; w--) {
                    const weekData: number[] = [];
                    for (let d = 0; d < 7; d++) {
                        const date = new Date(now);
                        date.setDate(date.getDate() - (w * 7 + (6 - d)));
                        const dateString = date.toISOString().split('T')[0];
                        weekData.push(data?.[dateString] || 0);
                    }
                    grid.push(weekData);
                }
                setHeatmapData(grid);
            } catch {
                setHeatmapData(buildEmptyGrid());
            } finally {
                setLoading(false);
            }
        };

        loadHeatmap();
    }, [userId]);

    const getColor = (intensity: number) => {
        if (intensity === 0) {
            return isDark ? '#262626' : '#EAECF0';
        }
        if (intensity === 1) {
            return isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.25)';
        }
        if (intensity === 2) {
            return isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.55)';
        }
        return primaryColor; // High intensity
    };

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>WORKOUT ACTIVITY</ThemedText>
                <ThemedText style={[styles.subtitle, { color: secondaryColor }]}>Last 4 months</ThemedText>
            </View>

            <View style={styles.chartContainer}>
                {/* Day labels */}
                <View style={styles.dayLabels}>
                    {DAYS.map((day, i) => (
                        <ThemedText key={i} style={[styles.dayLabel, { color: secondaryColor }]}>{day}</ThemedText>
                    ))}
                </View>

                {/* Heatmap grid */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.gridScroll}>
                    <View style={styles.grid}>
                        {loading ? (
                            <View style={{ height: 120, justifyContent: 'center', width: 300 }}>
                                <ActivityIndicator color={primaryColor} />
                            </View>
                        ) : (
                            heatmapData.map((week, weekIndex) => (
                                <View key={weekIndex} style={styles.weekColumn}>
                                    {week.map((intensity, dayIndex) => (
                                        <View
                                            key={dayIndex}
                                            style={[
                                                styles.cell,
                                                { backgroundColor: getColor(intensity) }
                                            ]}
                                        />
                                    ))}
                                </View>
                            ))
                        )}
                    </View>
                </ScrollView>
            </View>

            {/* Legend */}
            <View style={styles.legend}>
                <ThemedText style={[styles.legendText, { color: secondaryColor }]}>Less</ThemedText>
                {[0, 1, 2, 3].map((i) => (
                    <View key={i} style={[styles.legendCell, { backgroundColor: getColor(i) }]} />
                ))}
                <ThemedText style={[styles.legendText, { color: secondaryColor }]}>More</ThemedText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    subtitle: {
        fontSize: 11,
        fontWeight: '600',
    },
    chartContainer: {
        flexDirection: 'row',
    },
    dayLabels: {
        marginRight: 8,
        justifyContent: 'space-between',
    },
    dayLabel: {
        fontSize: 10,
        fontWeight: '600',
        height: 14,
        lineHeight: 14,
    },
    gridScroll: {
        flex: 1,
    },
    grid: {
        flexDirection: 'row',
    },
    weekColumn: {
        marginRight: 3,
    },
    cell: {
        width: 14,
        height: 14,
        borderRadius: 3,
        marginBottom: 3,
    },
    legend: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 12,
        gap: 4,
    },
    legendCell: {
        width: 12,
        height: 12,
        borderRadius: 2,
    },
    legendText: {
        fontSize: 10,
        fontWeight: '600',
    },
});
