import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { HeatmapDay } from '../useMyFitnessPage';

interface ConsistencyMatrixProps {
    data: HeatmapDay[];
}

export function ConsistencyMatrix({ data }: ConsistencyMatrixProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    // Default to last 28 days if data is empty or short
    const displayData = data.slice(-28);

    const getIntensityColor = (score: number) => {
        if (score === 0) return 'rgba(152, 162, 179, 0.1)'; // Empty
        if (score === 1) return `${primaryColor}30`; // Low
        if (score === 2) return `${primaryColor}70`; // Medium
        return primaryColor; // High (3 goals hit)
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
                        key={day.date}
                        style={[
                            styles.cell,
                            { backgroundColor: getIntensityColor(day.score) }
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
        width: 32, // (screen_width - padding - (intervals * gap)) / 7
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
