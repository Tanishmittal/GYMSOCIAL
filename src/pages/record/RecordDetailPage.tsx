import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRecordDetailPage } from './useRecordDetailPage';

export function RecordDetailPage() {
    const { name, history, handleBack } = useRecordDetailPage();

    const accentColor = useThemeColor({}, 'accent');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title={name as string}
                leftAction={{ icon: 'chevron.left', onPress: handleBack }}
                rightActions={[{ icon: 'ellipsis', onPress: () => console.log('Options') }]}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Visual Chart Placeholder */}
                <View style={[styles.chartContainer, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.chartHeader}>
                        <ThemedText style={styles.chartTitle}>Progress over 3 months</ThemedText>
                        <ThemedText style={[styles.chartSub, { color: secondaryColor }]}>Max Weight (lbs)</ThemedText>
                    </View>

                    {/* Mock Graph Implementation */}
                    <View style={styles.mockGraph}>
                        <View style={styles.mockGraphLines}>
                            {[...Array(5)].map((_, i) => (
                                <View key={i} style={[styles.graphLine, { borderTopColor: borderColor }]} />
                            ))}
                        </View>
                        <View style={styles.mockGraphPoints}>
                            {/* Visual representation of an upward trend */}
                            {[40, 60, 55, 75, 70, 90].map((h, i) => (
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
                        <ThemedText style={styles.pbValue}>245 lbs</ThemedText>
                    </View>
                    <View style={[styles.pbCard, { backgroundColor: cardBg, borderColor }]}>
                        <ThemedText style={[styles.pbLabel, { color: secondaryColor }]}>EST. 1RM</ThemedText>
                        <ThemedText style={styles.pbValue}>262 lbs</ThemedText>
                    </View>
                </View>

                {/* History List */}
                <View style={styles.historySection}>
                    <ThemedText style={styles.sectionTitle}>History</ThemedText>
                    {history.map((item, index) => (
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
                    ))}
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
