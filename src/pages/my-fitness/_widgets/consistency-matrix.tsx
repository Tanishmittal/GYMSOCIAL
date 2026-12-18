import { localDateKey } from '@/utils/date';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { HeatmapDay } from '../useMyFitnessPage';

interface ConsistencyMatrixProps {
    data?: HeatmapDay[];
}

export function ConsistencyMatrix({ data = [] }: ConsistencyMatrixProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    // Always guarantee 28 days of data
    const rawData = Array.isArray(data) ? data : [];
    let displayData: HeatmapDay[] = [];

    if (rawData.length >= 28) {
        displayData = rawData.slice(-28);
    } else {
        // Build 28 days ending today with existing data merged in
        const existingMap: Record<string, HeatmapDay> = {};
        rawData.forEach(d => {
            if (d && d.date) existingMap[d.date] = d;
        });

        const today = new Date();
        for (let i = 27; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const dateStr = localDateKey(d);
            displayData.push(
                existingMap[dateStr] || {
                    date: dateStr,
                    workouts: false,
                    nutrition: false,
                    water: false,
                    score: 0
                }
            );
        }
    }

    const getIntensityColor = (score: number) => {
        if (score === 0) {
            return isDark ? '#262626' : '#EAECF0';
        }
        if (score === 1) {
            return isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(0, 0, 0, 0.2)';
        }
        if (score === 2) {
            return isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.55)';
        }
        return primaryColor; // High (all 3 goals hit)
    };

    return (
        <View style={[styles.container, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.header}>
                <ThemedText style={styles.title}>CONSISTENCY MATRIX</ThemedText>
                <ThemedText style={styles.subtitle}>Last 28 Days</ThemedText>
            </View>

            <View style={styles.grid}>
                {displayData.map((day, index) => (
                    <View
                        key={day.date || index}
                        style={[
                            styles.cell,
                            { backgroundColor: getIntensityColor(day.score || 0) }
                        ]}
                    />
                ))}
            </View>

            <View style={styles.footer}>
                <View style={styles.legend}>
                    <ThemedText style={styles.legendText}>Intensity:</ThemedText>
                    <View style={styles.legendItems}>
                        {[0, 1, 2, 3].map(s => (
                            <View key={s} style={[styles.legendCell, { backgroundColor: getIntensityColor(s) }]} />
                        ))}
                    </View>
                </View>
                <View style={styles.indicators}>
                    <View style={styles.indicatorItem}>
                        <View style={[styles.dot, { backgroundColor: primaryColor }]} />
                        <ThemedText style={styles.indicatorLabel}>Nutrition • Training • Water</ThemedText>
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        marginBottom: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 16,
    },
    title: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
        opacity: 0.5,
    },
    subtitle: {
        fontSize: 10,
        fontWeight: '600',
        opacity: 0.4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        justifyContent: 'center',
    },
    cell: {
        width: 32,
        height: 32,
        borderRadius: 8,
    },
    footer: {
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    legend: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    legendText: {
        fontSize: 10,
        fontWeight: '600',
        opacity: 0.5,
    },
    legendItems: {
        flexDirection: 'row',
        gap: 4,
    },
    legendCell: {
        width: 12,
        height: 12,
        borderRadius: 3,
    },
    indicators: {
        flexDirection: 'row',
    },
    indicatorItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dot: {
        width: 4,
        height: 4,
        borderRadius: 2,
    },
    indicatorLabel: {
        fontSize: 10,
        fontWeight: '600',
        opacity: 0.5,
    },
});
