import { PrSection } from '@/components/myfitness/pr-section';
import { RoutineCard } from '@/components/myfitness/routine-card';
import { StatsOverview } from '@/components/myfitness/stats-overview';
import { WeeklySplit } from '@/components/myfitness/weekly-split';
import { WorkoutHeatmap } from '@/components/myfitness/workout-heatmap';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';

const MY_ROUTINES = [
    { id: '1', title: 'Push Day (A)', exercisesCount: 6, lastPerformed: '2 days ago' },
    { id: '2', title: 'Pull Day (A)', exercisesCount: 7, lastPerformed: 'Yesterday' },
    { id: '3', title: 'Legs - Squat Focus', exercisesCount: 5, lastPerformed: '4 days ago' },
];

const BentoBox = ({ children, style, title }: any) => {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    return (
        <View style={[styles.bentoBox, { backgroundColor: cardColor, borderColor }, style]}>
            {title && <ThemedText style={styles.bentoTitle}>{title}</ThemedText>}
            {children}
        </View>
    );
};

export default function MyFitnessScreen() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <ThemedView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>MyFitness</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>Fitness Command Center</ThemedText>
                    </View>
                    <TouchableOpacity style={[styles.headerIcon, { borderColor }]}>
                        <Ionicons name="settings-outline" size={24} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {/* --- BENTO GRID START --- */}
                <View style={styles.bentoGrid}>
                    {/* 1. Readiness Tile (1x1) */}
                    <BentoBox style={styles.tile1x1}>
                        <ThemedText style={styles.tileLabel}>Readiness</ThemedText>
                        <View style={styles.readinessContainer}>
                            <View style={[styles.readinessRing, { borderColor: primaryColor }]}>
                                <ThemedText style={styles.readinessValue}>88</ThemedText>
                            </View>
                        </View>
                        <ThemedText style={styles.tileSub}>Optimal</ThemedText>
                    </BentoBox>

                    {/* 2. Hydration Tile (1x1) */}
                    <BentoBox style={styles.tile1x1}>
                        <ThemedText style={styles.tileLabel}>Water</ThemedText>
                        <View style={styles.waterContainer}>
                            <View style={[styles.waterFill, { height: '65%', backgroundColor: '#2E90FA' }]} />
                            <Ionicons name="water" size={24} color="#FFF" style={styles.waterIcon} />
                        </View>
                        <ThemedText style={styles.tileSub}>1.8 / 3L</ThemedText>
                    </BentoBox>

                    {/* 3. Passive Logger Hero (2x2) */}
                    <BentoBox style={styles.tile2x2} title="Daily Log">
                        <View style={styles.passiveLogContent}>
                            <View style={styles.logStatus}>
                                <Ionicons name="calendar" size={20} color={primaryColor} />
                                <ThemedText style={styles.logStatusText}>Next: Push Day (A)</ThemedText>
                            </View>
                            <ThemedText style={[styles.logHint, { color: secondaryText }]}>
                                Last session: Dec 20 (45m)
                            </ThemedText>

                            <View style={styles.logActionRow}>
                                <TouchableOpacity
                                    style={[styles.miniAction, { backgroundColor: primaryColor }]}
                                    onPress={() => router.push('/log-workout')}
                                >
                                    <ThemedText style={styles.miniActionText}>Log Workout</ThemedText>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.miniAction, { backgroundColor: '#F2F4F7' }]}
                                    onPress={() => router.push('/log-nutrition')}
                                >
                                    <ThemedText style={[styles.miniActionText, { color: '#000' }]}>Log Food</ThemedText>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </BentoBox>

                    {/* 4. Weekly Plan Widget (New location) */}
                    <View style={{ width: '100%', marginTop: 10 }}>
                        <WeeklySplit />
                    </View>

                    {/* 5. Muscle Fatigue Radar (2x1) */}
                    <BentoBox style={styles.tile2x1} title="Muscle Recovery">
                        <View style={styles.fatigueWrapper}>
                            {['Chest', 'Back', 'Legs', 'Arms'].map((muscle, i) => (
                                <View key={muscle} style={styles.fatigueItem}>
                                    <ThemedText style={styles.fatigueLabel}>{muscle}</ThemedText>
                                    <View style={styles.fatigueBarBase}>
                                        <View style={[styles.fatigueBarFill, { width: `${[80, 40, 95, 20][i]}%`, backgroundColor: [primaryColor, '#FDB022', '#12B76A', '#F04438'][i] }]} />
                                    </View>
                                </View>
                            ))}
                        </View>
                    </BentoBox>

                    {/* 6. Active Goals */}
                    <BentoBox style={styles.tile2x1} title="Active Goals">
                        <View style={styles.goalItem}>
                            <View style={styles.goalHeader}>
                                <ThemedText style={styles.goalText}>Bench 100kg</ThemedText>
                                <ThemedText style={styles.goalPercent}>85%</ThemedText>
                            </View>
                            <View style={styles.goalProgressBase}>
                                <View style={[styles.goalProgressFill, { width: '85%', backgroundColor: primaryColor }]} />
                            </View>
                        </View>
                        <View style={styles.goalItem}>
                            <View style={styles.goalHeader}>
                                <ThemedText style={styles.goalText}>Lose 2kg Fat</ThemedText>
                                <ThemedText style={styles.goalPercent}>40%</ThemedText>
                            </View>
                            <View style={styles.goalProgressBase}>
                                <View style={[styles.goalProgressFill, { width: '40%', backgroundColor: '#7F56D9' }]} />
                            </View>
                        </View>
                    </BentoBox>
                </View>

                {/* --- ANALYTICS SECTION --- */}
                <View style={styles.classicSection}>
                    <ThemedText style={styles.sectionTitle}>Consistency</ThemedText>
                    {/* Replaced ActivityHeatmap with the better WorkoutHeatmap widget from profile */}
                    <WorkoutHeatmap />
                    <StatsOverview />
                </View>

                {/* --- ROUTINES --- */}
                <View style={styles.classicSection}>
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>My Routines</ThemedText>
                        <TouchableOpacity><ThemedText style={{ color: primaryColor, fontWeight: '700' }}>EDIT</ThemedText></TouchableOpacity>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.routinesScroll}>
                        {MY_ROUTINES.map((routine) => (
                            <RoutineCard
                                key={routine.id}
                                title={routine.title}
                                exercisesCount={routine.exercisesCount}
                                lastPerformed={routine.lastPerformed}
                            />
                        ))}
                    </ScrollView>
                </View>

                <View style={[styles.classicSection, { marginBottom: 100 }]}>
                    <ThemedText style={styles.sectionTitle}>Records \u0026 History</ThemedText>
                    <PrSection />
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
        paddingTop: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
    },
    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bentoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 15,
        gap: 10,
    },
    bentoBox: {
        borderRadius: 24,
        borderWidth: 1,
        padding: 16,
    },
    bentoTitle: {
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 12,
        opacity: 0.6,
    },
    tile1x1: {
        width: '48.2%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    tile2x1: {
        width: '100%',
        paddingVertical: 20,
    },
    tile2x2: {
        width: '100%',
        aspectRatio: 1.6,
    },
    tileLabel: {
        fontSize: 12,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    tileSub: {
        fontSize: 12,
        fontWeight: '700',
    },
    readinessContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    readinessRing: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    readinessValue: {
        fontSize: 24,
        fontWeight: '900',
    },
    waterContainer: {
        width: 60,
        height: 90,
        backgroundColor: '#F2F4F7',
        borderRadius: 12,
        overflow: 'hidden',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },
    waterFill: {
        width: '100%',
        position: 'absolute',
        bottom: 0,
    },
    waterIcon: {
        marginBottom: 10,
    },
    passiveLogContent: {
        flex: 1,
        justifyContent: 'center',
    },
    logStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    logStatusText: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    logHint: {
        fontSize: 13,
        marginBottom: 20,
    },
    logActionRow: {
        flexDirection: 'row',
        gap: 10,
    },
    miniAction: {
        flex: 1,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    miniActionText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    fatigueWrapper: {
        gap: 12,
    },
    fatigueItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    fatigueLabel: {
        width: 50,
        fontSize: 12,
        fontWeight: 'bold',
    },
    fatigueBarBase: {
        flex: 1,
        height: 6,
        backgroundColor: '#EAECF0',
        borderRadius: 3,
    },
    fatigueBarFill: {
        height: '100%',
        borderRadius: 3,
    },
    goalItem: {
        marginBottom: 16,
    },
    goalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    goalText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    goalPercent: {
        fontSize: 14,
        fontWeight: '900',
    },
    goalProgressBase: {
        height: 8,
        backgroundColor: '#EAECF0',
        borderRadius: 4,
    },
    goalProgressFill: {
        height: '100%',
        borderRadius: 4,
    },
    classicSection: {
        marginTop: 40,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '900',
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    routinesScroll: {
        paddingLeft: 20,
        paddingRight: 8,
    }
});
