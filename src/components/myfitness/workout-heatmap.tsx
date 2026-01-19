import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

// Generate mock data for the last 16 weeks (4 months)
const generateHeatmapData = () => {
    const data: number[][] = [];
    for (let week = 0; week < 16; week++) {
        const weekData: number[] = [];
        for (let day = 0; day < 7; day++) {
            // Random intensity 0-4 (0 = no workout, 4 = intense)
            weekData.push(Math.floor(Math.random() * 5));
        }
        data.push(weekData);
    }
    return data;
};

const HEATMAP_DATA = generateHeatmapData();
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const getColor = (intensity: number, accentColor: string) => {
    const opacity = intensity * 0.25;
    if (intensity === 0) return '#E5E5EA';
    return `rgba(127, 86, 217, ${opacity})`;
};

export function WorkoutHeatmap() {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');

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
                        {HEATMAP_DATA.map((week, weekIndex) => (
                            <View key={weekIndex} style={styles.weekColumn}>
                                {week.map((intensity, dayIndex) => (
                                    <View
                                        key={dayIndex}
                                        style={[
                                            styles.cell,
                                            { backgroundColor: getColor(intensity, accentColor) }
                                        ]}
                                    />
                                ))}
                            </View>
                        ))}
                    </View>
                </ScrollView>
            </View>

            {/* Legend */}
            <View style={styles.legend}>
                <ThemedText style={[styles.legendText, { color: secondaryColor }]}>Less</ThemedText>
                {[0, 1, 2, 3, 4].map((i) => (
                    <View key={i} style={[styles.legendCell, { backgroundColor: getColor(i, accentColor) }]} />
                ))}
                <ThemedText style={[styles.legendText, { color: secondaryColor }]}>More</ThemedText>
            </View>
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
