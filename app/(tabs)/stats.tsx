import { ActivityHeatmap } from '@/components/stats/activity-heatmap';
import { PrSection } from '@/components/stats/pr-section';
import { StatsOverview } from '@/components/stats/stats-overview';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

export default function StatsScreen() {
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header Section */}
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>Stats</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>Visualize your progress</ThemedText>
                    </View>
                    <TouchableOpacity style={[styles.headerIcon, { backgroundColor: cardColor, borderColor }]}>
                        <Ionicons name="share-outline" size={24} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {/* Main Stats Overview */}
                <StatsOverview />

                {/* Consistency Heatmap */}
                <ActivityHeatmap />

                {/* Personal Records */}
                <PrSection />

                {/* Extra Stats Section */}
                <View style={[styles.section, { paddingBottom: 100 }]}>
                    <ThemedText style={styles.sectionTitle}>Volume Distribution</ThemedText>
                    <View style={[styles.volumeCard, { backgroundColor: cardColor, borderColor }]}>
                        <View style={styles.volumeBarRow}>
                            {['Push', 'Pull', 'Legs', 'Core'].map((cat, i) => (
                                <View key={cat} style={styles.volumeColumn}>
                                    <View style={[styles.barContainer, { backgroundColor: backgroundColor }]}>
                                        <View
                                            style={[
                                                styles.barFill,
                                                {
                                                    height: `${[75, 60, 90, 45][i]}%`,
                                                    backgroundColor: [primaryColor, '#7F56D9', '#F04438', '#12B76A'][i]
                                                }
                                            ]}
                                        />
                                    </View>
                                    <ThemedText style={styles.barLabel}>{cat}</ThemedText>
                                </View>
                            ))}
                        </View>
                    </View>
                </View>

            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    section: {
        marginTop: 32,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    volumeCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 20,
    },
    volumeBarRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-end',
        height: 150,
    },
    volumeColumn: {
        alignItems: 'center',
        flex: 1,
    },
    barContainer: {
        width: 30,
        height: 120,
        borderRadius: 6,
        overflow: 'hidden',
        justifyContent: 'flex-end',
    },
    barFill: {
        width: '100%',
        borderRadius: 6,
    },
    barLabel: {
        fontSize: 12,
        marginTop: 8,
        color: '#667085',
        fontWeight: '500',
    },
});

