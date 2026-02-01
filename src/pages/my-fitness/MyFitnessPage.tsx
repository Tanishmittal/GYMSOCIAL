import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GoalUpdateModal } from '@/widgets/my-fitness/goal-update-modal';
import { NewGoalModal } from '@/widgets/my-fitness/new-goal-modal';
import { PrSection } from '@/widgets/my-fitness/pr-section';
import { StatsOverview } from '@/widgets/my-fitness/stats-overview';
import { WaterTracker } from '@/widgets/my-fitness/water-tracker';
import { WeeklySplit } from '@/widgets/my-fitness/weekly-split';
import { WorkoutHeatmap } from '@/widgets/my-fitness/workout-heatmap';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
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
    const borderColor = useThemeColor({}, 'border');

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
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>MyFitness</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>Fitness Command Center</ThemedText>
                    </View>
                    <TouchableOpacity style={[styles.headerIcon, { borderColor }]}>
                        <IconSymbol name="gearshape" size={24} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {/* --- BENTO GRID START --- */}
                <View style={styles.bentoGrid}>
                    {/* 1. Daily Log Hero (2x2) - PRIMARY ACTION */}
                    <BentoBox style={styles.tile2x2} title="Daily Log">
                        <View style={styles.passiveLogContent}>
                            <View style={styles.logStatus}>
                                <IconSymbol name="calendar" size={20} color={primaryColor} />
                                <ThemedText style={styles.logStatusText}>Next: Push Day (A)</ThemedText>
                            </View>
                            <ThemedText style={[styles.logHint, { color: secondaryText }]}>
                                Last session: Dec 20 (45m)
                            </ThemedText>

                            <View style={styles.logActionRow}>
                                <TouchableOpacity
                                    style={[styles.miniAction, { backgroundColor: primaryColor }]}
                                    onPress={() => router.push({ pathname: '/workout/player', params: { id: 'session1', title: 'Chest & Tri Banger' } })}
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

                    {/* 2. Water Tracker (2x1) */}
                    <BentoBox style={styles.tile2x1} title="Water Tracker">
                        <WaterTracker
                            glasses={nutritionStats.water}
                            onSetGlasses={setWaterAmount}
                            goalMl={3000}
                        />
                    </BentoBox>

                    {/* 3. Today's Nutrition (2x1) */}
                    <BentoBox style={styles.tile2x1} title="Today's Nutrition">
                        <View style={styles.nutritionRow}>
                            <View style={styles.nutritionItem}>
                                <ThemedText style={styles.nutritionValue}>{nutritionStats.calories}</ThemedText>
                                <ThemedText style={[styles.nutritionLabel, { color: secondaryText }]}>kcal</ThemedText>
                            </View>
                            <View style={[styles.nutritionDivider, { backgroundColor: borderColor }]} />
                            <View style={styles.nutritionItem}>
                                <ThemedText style={[styles.nutritionValue, { color: '#F04438' }]}>{nutritionStats.protein}g</ThemedText>
                                <ThemedText style={[styles.nutritionLabel, { color: secondaryText }]}>protein</ThemedText>
                            </View>
                            <View style={[styles.nutritionDivider, { backgroundColor: borderColor }]} />
                            <View style={styles.nutritionItem}>
                                <ThemedText style={[styles.nutritionValue, { color: '#12B76A' }]}>{nutritionStats.carbs}g</ThemedText>
                                <ThemedText style={[styles.nutritionLabel, { color: secondaryText }]}>carbs</ThemedText>
                            </View>
                            <View style={[styles.nutritionDivider, { backgroundColor: borderColor }]} />
                            <View style={styles.nutritionItem}>
                                <ThemedText style={[styles.nutritionValue, { color: '#FDB022' }]}>{nutritionStats.fats}g</ThemedText>
                                <ThemedText style={[styles.nutritionLabel, { color: secondaryText }]}>fats</ThemedText>
                            </View>
                        </View>
                    </BentoBox>

                    {/* 3. Active Goals (2x1) */}
                    <BentoBox style={styles.tile2x1}>
                        <View style={styles.goalHeaderRow}>
                            <ThemedText style={styles.bentoTitle}>ACTIVE GOALS</ThemedText>
                            <TouchableOpacity style={styles.addGoalBtn} onPress={() => setNewGoalModalVisible(true)}>
                                <IconSymbol name="plus.circle.fill" size={24} color={primaryColor} />
                            </TouchableOpacity>
                        </View>
                        {loading ? (
                            <ActivityIndicator color={primaryColor} />
                        ) : goals.length === 0 ? (
                            <ThemedText style={{ opacity: 0.6, fontSize: 13 }}>No active goals. Add some to stay motivated!</ThemedText>
                        ) : (
                            goals.map((goal) => {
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
                            })
                        )}
                    </BentoBox>

                    {/* 4. Weekly Plan Widget (Full Width) */}
                    <View style={{ width: '100%' }}>
                        <WeeklySplit userId={user?.id} />
                    </View>

                    {/* 5. Muscle Recovery (2x1) - Passive Info */}
                    <BentoBox style={styles.tile2x1} title="Muscle Recovery">
                        <View style={styles.fatigueWrapper}>
                            {fatigue.map((item, i) => (
                                <View key={item.label} style={styles.fatigueItem}>
                                    <ThemedText style={styles.fatigueLabel}>{item.label}</ThemedText>
                                    <View style={styles.fatigueBarBase}>
                                        <View style={[styles.fatigueBarFill, { width: `${item.value}%`, backgroundColor: i === 0 ? primaryColor : i === 1 ? '#FDB022' : i === 2 ? '#12B76A' : '#F04438' }]} />
                                    </View>
                                </View>
                            ))}
                        </View>
                    </BentoBox>
                </View>

                {/* --- ANALYTICS SECTION --- */}
                <View style={styles.classicSection}>
                    <ThemedText style={styles.sectionTitle}>Consistency</ThemedText>
                    <WorkoutHeatmap userId={user?.id} />
                    <StatsOverview userId={user?.id} />
                </View>

                <View style={[styles.classicSection, { marginBottom: 100 }]}>
                    <ThemedText style={styles.sectionTitle}>Records \u0026 History</ThemedText>
                    <PrSection userId={user?.id} />
                </View>
            </ScrollView>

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
});
