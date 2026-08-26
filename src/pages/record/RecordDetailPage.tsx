import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRecordDetailPage } from './useRecordDetailPage';

export function RecordDetailPage() {
    const { name, history, handleBack } = useRecordDetailPage();

    const accentColor = useThemeColor({}, 'accent');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    const maxWeightVal = history.length > 0 ? Math.max(...history.map(h => h.weightVal || 0), 0) : 0;
    const est1RMVal = history.length > 0 ? Math.max(...history.map(h => Math.round((h.weightVal || 0) * 1.12)), 0) : 0;

    // Scale history points for graph (chronological order)
    const graphData = history.length > 0
        ? [...history].reverse().slice(-6).map(h => {
            return maxWeightVal > 0 ? Math.max(10, Math.round(((h.weightVal || 0) / maxWeightVal) * 100)) : 0;
        })
        : [0, 0, 0, 0, 0, 0];

    const handleOptions = () => {
        Alert.alert(
            `${name || 'Record'} Options`,
            "Choose an action:",
            [
                { text: "Share Record", onPress: () => Alert.alert("Shared", "Record copied to clipboard!") },
                { text: "Close", style: "cancel" }
            ]
        );
    };

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title={name as string}
                leftAction={{ icon: 'chevron.left', onPress: handleBack }}
                rightActions={[{ icon: 'ellipsis', onPress: handleOptions }]}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Visual Chart Placeholder */}
                <View style={[styles.chartContainer, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.chartHeader}>
                        <ThemedText style={styles.chartTitle}>Progress over time</ThemedText>
                        <ThemedText style={[styles.chartSub, { color: secondaryColor }]}>Max Weight (lbs)</ThemedText>
                    </View>

                    {/* Dynamic Graph Implementation */}
                    <View style={styles.mockGraph}>
                        <View style={styles.mockGraphLines}>
                            {[...Array(5)].map((_, i) => (
                                <View key={i} style={[styles.graphLine, { borderTopColor: borderColor }]} />
                            ))}
                        </View>
                        <View style={styles.mockGraphPoints}>
                            {graphData.map((h, i) => (
                                <View key={i} style={styles.graphColumn}>
                                    <View style={[styles.graphPoint, { height: `${h}%`, backgroundColor: accentColor }]} />
                                </View>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Personal Bests */}
                <View style={styles.pbRow}>
                    <View style={[styles.pbCard, { backgroundColor: cardBg, borderColor }]}>
                        <ThemedText style={[styles.pbLabel, { color: secondaryColor }]}>MAX WEIGHT</ThemedText>
                        <ThemedText style={styles.pbValue}>{maxWeightVal > 0 ? `${maxWeightVal} lbs` : '0 lbs'}</ThemedText>
                    </View>
                    <View style={[styles.pbCard, { backgroundColor: cardBg, borderColor }]}>
                        <ThemedText style={[styles.pbLabel, { color: secondaryColor }]}>EST. 1RM</ThemedText>
                        <ThemedText style={styles.pbValue}>{est1RMVal > 0 ? `${est1RMVal} lbs` : '0 lbs'}</ThemedText>
                    </View>
                </View>

                {/* History List */}
                <View style={styles.historySection}>
                    <ThemedText style={styles.sectionTitle}>History</ThemedText>
                    {history.length === 0 ? (
                        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                            <ThemedText style={{ color: secondaryColor }}>
                                No logged history for this exercise yet.
                            </ThemedText>
                        </View>
                    ) : (
                        history.map((item, index) => (
                            <View key={index} style={[styles.historyItem, { borderBottomColor: borderColor }]}>
                                <View>
                                    <ThemedText style={styles.historyDate}>{item.date}</ThemedText>
                                    <ThemedText style={[styles.historyVolume, { color: secondaryColor }]}>Volume: {item.volume}</ThemedText>
                                </View>
                                <View style={styles.historyRight}>
                                    {item.pr && (
                                        <View style={styles.prBadge}>
                                            <IconSymbol name="bolt.fill" size={10} color="#FDB022" />
                                            <ThemedText style={styles.prBadgeText}>PR</ThemedText>
                                        </View>
                                    )}
                                    <ThemedText style={styles.historyWeight}>{item.weight}</ThemedText>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    chartContainer: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 20,
        marginBottom: 20,
    },
    chartHeader: {
        marginBottom: 24,
    },
    chartTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    chartSub: {
        fontSize: 12,
        fontWeight: '600',
    },
    mockGraph: {
        height: 150,
        justifyContent: 'flex-end',
    },
    mockGraphLines: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
    },
    graphLine: {
        borderTopWidth: 1,
        height: 1,
        opacity: 0.5,
    },
    mockGraphPoints: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingHorizontal: 10,
        height: '100%',
    },
    graphColumn: {
        flex: 1,
        alignItems: 'center',
    },
    graphPoint: {
        width: 12,
        borderRadius: 6,
    },
    pbRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 32,
    },
    pbCard: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
    },
    pbLabel: {
        fontSize: 10,
        fontWeight: 'bold',
        letterSpacing: 1,
        marginBottom: 4,
    },
    pbValue: {
        fontSize: 20,
        fontWeight: '900',
    },
    historySection: {
        marginTop: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    historyItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    historyDate: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    historyVolume: {
        fontSize: 13,
    },
    historyRight: {
        alignItems: 'flex-end',
    },
    historyWeight: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    prBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(253, 176, 34, 0.1)',
        paddingVertical: 2,
        paddingHorizontal: 6,
        borderRadius: 4,
        marginBottom: 4,
        gap: 2,
    },
    prBadgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#FDB022',
    }
});
