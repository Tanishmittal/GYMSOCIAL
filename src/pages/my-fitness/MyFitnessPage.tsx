import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { BodyRecoveryMap } from './_widgets/body-recovery-map';
import { GoalUpdateModal } from './_widgets/goal-update-modal';
import { MacroLiquidCard } from './_widgets/macro-liquid-card';
import { DashboardMode, ModeSwitcher } from './_widgets/mode-switcher';
import { NewGoalModal } from './_widgets/new-goal-modal';
import { PrSection } from './_widgets/pr-section';
import { SmartFAB } from './_widgets/smart-fab';
import { StatsOverview } from './_widgets/stats-overview';
import { WaterTracker } from './_widgets/water-tracker';
import { WeeklySplit } from './_widgets/weekly-split';
import { WorkoutHeatmap } from './_widgets/workout-heatmap';
import { useMyFitnessPage } from './useMyFitnessPage';

interface BentoBoxProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    title?: string;
}

const BentoBox = ({ children, style, title }: BentoBoxProps) => {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    return (
        <View style={[styles.bentoBox, { backgroundColor: cardColor, borderColor }, style]}>
            {title && <ThemedText style={styles.bentoTitle}>{title}</ThemedText>}
            {children}
        </View>
    );
};

export function MyFitnessPage() {
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const borderColor = useThemeColor({}, 'border');

    // Pro Max Modes
    const [dashboardMode, setDashboardMode] = React.useState<DashboardMode>('TRAINING');

    const {
        user,
        nutritionStats,
        fatigue,
        goals,
        readiness,
        loading,
        updateModalVisible,
        setUpdateModalVisible,
        newGoalModalVisible,
        setNewGoalModalVisible,
        selectedGoal,
        setSelectedGoal,
        loadDashboardData,
        incrementWater,
        decrementWater,
        setWaterAmount
    } = useMyFitnessPage();

    const readinessLabel = readiness > 80 ? 'Optimal' : readiness > 50 ? 'Moderate' : 'Fatigued';
    const readinessColor = readiness > 80 ? primaryColor : readiness > 50 ? '#FDB022' : '#F04438';

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={{ flex: 1 }}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <ThemedText type="title" style={styles.headerTitle}>MyFitness</ThemedText>
                            <ThemedText style={{ color: secondaryText }}>Command Center</ThemedText>
                        </View>
                        <ModeSwitcher mode={dashboardMode} onChange={setDashboardMode} />
                    </View>

                    {/* --- PRO MAX CONTENT START --- */}
                    <View style={styles.proGrid}>
                        {dashboardMode === 'TRAINING' ? (
                            <>
                                {/* TRAINING MODE WIDGETS */}
                                <BodyRecoveryMap fatigueData={fatigue} />

                                <BentoBox style={styles.tile2x1} title="Active Splits">
                                    <WeeklySplit userId={user?.id} />
                                </BentoBox>

                                <View style={styles.bentoGrid}>
                                    <BentoBox style={styles.tile1x1} title="Readiness">
                                        <View style={styles.readinessContainer}>
                                            <View style={[styles.readinessRing, { borderColor: readinessColor }]}>
                                                <ThemedText style={[styles.readinessValue, { color: readinessColor }]}>
                                                    {readiness}%
                                                </ThemedText>
                                            </View>
                                            <ThemedText style={styles.tileSub}>{readinessLabel}</ThemedText>
                                        </View>
                                    </BentoBox>

                                    <BentoBox style={styles.tile1x1} title="Next Session">
                                        <View style={styles.passiveLogContent}>
                                            <IconSymbol name="dumbbell.fill" size={32} color={accentColor} />
                                            <ThemedText style={[styles.tileSub, { marginTop: 10 }]}>Push (A)</ThemedText>
                                            <ThemedText style={{ fontSize: 10, opacity: 0.6 }}>Tomorrow</ThemedText>
                                        </View>
                                    </BentoBox>
                                </View>

                                <View style={styles.classicSection}>
                                    <ThemedText style={styles.sectionTitle}>Consistency</ThemedText>
                                    <WorkoutHeatmap userId={user?.id} />
                                    <StatsOverview userId={user?.id} />
                                </View>

                                <View style={[styles.classicSection, { marginBottom: 100 }]}>
                                    <ThemedText style={styles.sectionTitle}>Records \u0026 History</ThemedText>
                                    <PrSection userId={user?.id} />
                                </View>
                            </>
                        ) : (
                            <>
                                {/* NUTRITION MODE WIDGETS */}
                                <MacroLiquidCard stats={nutritionStats} />

                                <View style={styles.bentoGrid}>
                                    <BentoBox style={styles.tile2x1} title="Water Tank">
                                        {/* Using upgraded Water Tracker visualization */}
                                        <WaterTracker
                                            glasses={nutritionStats.water}
                                            onSetGlasses={setWaterAmount}
                                            goalMl={3000}
                                        />
                                    </BentoBox>
                                </View>

                                {/* Goals Section - Fits better in Nutrition context usually */}
                                <BentoBox style={[styles.tile2x1, { marginHorizontal: 15, marginTop: 10 }]}>
                                    <View style={styles.goalHeaderRow}>
                                        <ThemedText style={styles.bentoTitle}>ACTIVE GOALS</ThemedText>
                                        <TouchableOpacity style={styles.addGoalBtn} onPress={() => setNewGoalModalVisible(true)}>
                                            <IconSymbol name="plus.circle.fill" size={24} color={primaryColor} />
                                        </TouchableOpacity>
                                    </View>
                                    {goals.map((goal) => {
                                        const percent = Math.round((goal.current_value / goal.target_value) * 100);
                                        return (
                                            <Pressable
                                                key={goal.id}
                                                style={styles.goalItem}
                                                onPress={() => {
                                                    setSelectedGoal(goal);
                                                    setUpdateModalVisible(true);
                                                }}
                                            >
                                                <View style={styles.goalHeader}>
                                                    <ThemedText style={styles.goalText}>{goal.title} ({goal.target_value}{goal.unit})</ThemedText>
                                                    <ThemedText style={styles.goalPercent}>{percent}%</ThemedText>
                                                </View>
                                                <View style={styles.goalProgressBase}>
                                                    <View style={[styles.goalProgressFill, { width: `${Math.min(100, percent)}%`, backgroundColor: percent >= 100 ? '#12B76A' : primaryColor }]} />
                                                </View>
                                            </Pressable>
                                        );
                                    })}
                                </BentoBox>
                            </>
                        )}
                    </View>
                </ScrollView>

                {/* Floating Action Button */}
                <SmartFAB mode={dashboardMode} />

                <GoalUpdateModal
                    visible={updateModalVisible}
                    goal={selectedGoal}
                    onClose={() => setUpdateModalVisible(false)}
                    onUpdate={loadDashboardData}
                />

                <NewGoalModal
                    visible={newGoalModalVisible}
                    userId={user?.id || ''}
                    onClose={() => setNewGoalModalVisible(false)}
                    onCreated={loadDashboardData}
                />
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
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
    waterTrackerHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: -35,
        marginBottom: 15,
    },
    waterRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        justifyContent: 'center',
    },
    waterGlass: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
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
    goalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    addGoalBtn: {
        padding: 4,
    },
    nutritionRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingTop: 8,
    },
    nutritionItem: {
        alignItems: 'center',
    },
    nutritionValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    nutritionLabel: {
        fontSize: 11,
        marginTop: 2,
    },
    nutritionDivider: {
        width: 1,
        height: 30,
    },
    proGrid: {
        gap: 16,
        paddingHorizontal: 15,
    },
});
