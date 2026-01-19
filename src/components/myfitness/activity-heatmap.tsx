import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

// Simple mock data for 12 weeks
const WEEKS = 12;
const DAYS_PER_WEEK = 7;

// Randomly generate activity (0 to 3 intensity)
const ACTIVITY_DATA = Array.from({ length: WEEKS * DAYS_PER_WEEK }, () => Math.floor(Math.random() * 4));

export function ActivityHeatmap() {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const getIntensityColor = (intensity: number) => {
        if (intensity === 0) return '#EAECF0';
        if (intensity === 1) return primaryColor + '40';
        if (intensity === 2) return primaryColor + '80';
        return primaryColor;
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <ThemedText style={styles.title}>Consistency</ThemedText>
                <ThemedText style={[styles.subtitle, { color: secondaryText }]}>Last 90 days</ThemedText>
            </View>

            <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.grid}>
                        {Array.from({ length: DAYS_PER_WEEK }).map((_, rowIndex) => (
                            <View key={rowIndex} style={styles.row}>
                                {Array.from({ length: WEEKS }).map((_, colIndex) => {
                                    const index = colIndex * DAYS_PER_WEEK + rowIndex;
                                    const intensity = ACTIVITY_DATA[index];
                                    return (
                                        <View
                                            key={colIndex}
                                            style={[
                                                styles.square,
                                                { backgroundColor: getIntensityColor(intensity) }
                                            ]}
                                        />
                                    );
                                })}
                            </View>
                        ))}
                    </View>
                </ScrollView>

                <View style={styles.legend}>
                    <ThemedText style={styles.legendText}>Less</ThemedText>
                    {[0, 1, 2, 3].map(level => (
                        <View key={level} style={[styles.legendSquare, { backgroundColor: getIntensityColor(level) }]} />
                    ))}
                    <ThemedText style={styles.legendText}>More</ThemedText>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 32,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 12,
    },
    card: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
    },
    scrollContent: {
        paddingRight: 16,
    },
    grid: {
        gap: 4,
    },
    row: {
        flexDirection: 'row',
        gap: 4,
    },
    square: {
        width: 12,
        height: 12,
        borderRadius: 2,
    },
    legend: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 16,
        gap: 4,
    },
    legendSquare: {
        width: 10,
        height: 10,
        borderRadius: 2,
    },
    legendText: {
        fontSize: 10,
        color: '#667085',
        marginHorizontal: 4,
    }
});
