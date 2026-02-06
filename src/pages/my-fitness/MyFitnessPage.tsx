import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { ActivityGlide } from './_widgets/activity-glide';
import { CommandBar } from './_widgets/command-bar';
import { ConsistencyMatrix } from './_widgets/consistency-matrix';
import { GoalUpdateModal } from './_widgets/goal-update-modal';
import { HaloCalorieRing } from './_widgets/halo-calorie-ring';
import { MacroPillGrid } from './_widgets/macro-pill-grid';
import { DashboardMode, ModeSwitcher } from './_widgets/mode-switcher';
import { NewGoalModal } from './_widgets/new-goal-modal';
import { PrSection } from './_widgets/pr-section';
import { SmartFAB } from './_widgets/smart-fab';
import { StatsOverview } from './_widgets/stats-overview';
import { VitalSignCard } from './_widgets/vital-sign-card';
import { WaterTracker } from './_widgets/water-tracker';
import { WeeklySplit } from './_widgets/weekly-split';
import { WorkoutHeatmap } from './_widgets/workout-heatmap';
import { ExerciseLibrary } from './exercise-library/ExerciseLibrary';
import { MyFitnessSetup } from './MyFitnessSetup';
import { RoutineBuilder } from './routine-builder/RoutineBuilder';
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
    const cardBg = useThemeColor({}, 'card');

    // Pro Max Modes
    const [dashboardMode, setDashboardMode] = React.useState<DashboardMode>('TRAINING');

    const {
        user,
        nutritionStats,
        fatigue,
        goals,
        readiness,
        calorieTarget,
        macroTargets,
        profile,
        heatmap,
        loading,
        isProfileComplete,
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

    const greeting = new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening';
    const kcalLeft = calorieTarget - nutritionStats.calories;
    const briefing = `Good ${greeting}, ${profile?.name?.split(' ')[0] || 'Warrior'}. You're ${kcalLeft > 0 ? `${kcalLeft}kcal away from your goal.` : 'on track today!'}`;

    const [routineBuilderVisible, setRoutineBuilderVisible] = React.useState(false);
    const [exerciseLibraryVisible, setExerciseLibraryVisible] = React.useState(false);

    const readinessLabel = readiness > 80 ? 'Optimal' : readiness > 50 ? 'Moderate' : 'Fatigued';
    const readinessColor = readiness > 80 ? primaryColor : readiness > 50 ? '#FDB022' : '#F04438';

    if (!isProfileComplete && !loading) {
        return <MyFitnessSetup userId={user?.id || ''} onComplete={loadDashboardData} />;
    }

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

                    <VitalSignCard profile={profile} />

                    <View style={styles.briefingContainer}>
                        <IconSymbol name="sparkles" size={14} color={accentColor} />
                        <ThemedText style={styles.briefingText}>{briefing}</ThemedText>
                    </View>

                    <CommandBar
                        onAddWater={incrementWater}
                        onLogWeight={() => { }} // Placeholder for now
                        onNewMeal={() => router.push('/log-nutrition')}
                        onStartWorkout={() => setDashboardMode('TRAINING')}
                    />

                    <ConsistencyMatrix data={heatmap} />

                    {/* --- PRO MAX CONTENT START --- */}
                    <View style={styles.proGrid}>
                        {dashboardMode === 'TRAINING' ? (
                            <>
                                {/* TRAINING MODE WIDGETS - IRREGULAR BENTO GRID */}
                                <View style={styles.irregularGrid}>
                                    {/* Column 1: Visual Anchor & Passive Info */}
                                    <View style={styles.gridColumn}>
                                        <BentoBox style={styles.tile2x2} title="SYSTEM STATUS">
                                            <HaloCalorieRing
                                                readiness={readiness}
                                                caloriesConsumed={nutritionStats.calories}
                                                calorieTarget={calorieTarget}
                                            />
                                        </BentoBox>

                                        <BentoBox style={styles.tile1x1} title="NEXT UP">
                                            <View style={styles.passiveLogContent}>
                                                <IconSymbol name="dumbbell.fill" size={32} color={accentColor} />
                                                <ThemedText style={[styles.tileSub, { marginTop: 10 }]}>Push (A)</ThemedText>
                                                <ThemedText style={{ fontSize: 10, opacity: 0.6 }}>Tomorrow</ThemedText>
                                            </View>
                                        </BentoBox>
                                    </View>

                                    {/* Column 2: Data Hub & Consistency */}
                                    <View style={styles.gridColumn}>
                                        <BentoBox style={styles.tile2x2_long} title="ACTIVE SPLIT">
                                            <WeeklySplit userId={user?.id} />
                                        </BentoBox>

                                        <BentoBox style={styles.tile1x1} title="ACTIVITY INTENSITY">
                                            <ActivityGlide height={60} />
                                        </BentoBox>
                                    </View>
                                </View>

                                <View style={styles.classicSection}>
                                    <View style={styles.sectionHeaderRow}>
                                        <ThemedText style={styles.sectionTitle}>Workout Tools</ThemedText>
                                    </View>
                                    <View style={styles.toolGrid}>
                                        <Pressable
                                            style={[styles.toolCard, { backgroundColor: cardBg, borderColor }]}
                                            onPress={() => setRoutineBuilderVisible(true)}
                                        >
                                            <IconSymbol name="plus.circle.fill" size={24} color={accentColor} />
                                            <ThemedText style={styles.toolText}>Create Routine</ThemedText>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.toolCard, { backgroundColor: cardBg, borderColor }]}
                                            onPress={() => setExerciseLibraryVisible(true)}
                                        >
                                            <IconSymbol name="book.fill" size={24} color={accentColor} />
                                            <ThemedText style={styles.toolText}>Exercise Library</ThemedText>
                                        </Pressable>
                                    </View>
                                </View>

                                <View style={styles.classicSection}>
                                    <View style={styles.sectionHeaderRow}>
                                        <ThemedText style={styles.sectionTitle}>Workout Tools</ThemedText>
                                    </View>
                                    <View style={styles.toolGrid}>
                                        <Pressable
                                            style={[styles.toolCard, { backgroundColor: cardBg, borderColor }]}
                                            onPress={() => setRoutineBuilderVisible(true)}
                                        >
                                            <IconSymbol name="plus.circle.fill" size={24} color={accentColor} />
                                            <ThemedText style={styles.toolText}>Create Routine</ThemedText>
                                        </Pressable>
                                        <Pressable
                                            style={[styles.toolCard, { backgroundColor: cardBg, borderColor }]}
                                            onPress={() => setExerciseLibraryVisible(true)}
                                        >
                                            <IconSymbol name="book.fill" size={24} color={accentColor} />
                                            <ThemedText style={styles.toolText}>Exercise Library</ThemedText>
                                        </Pressable>
                                    </View>
                                </View>

                                <View style={styles.classicSection}>
                                    <ThemedText style={styles.sectionTitle}>Performance Analytics</ThemedText>
                                    <WorkoutHeatmap userId={user?.id} />
                                    <StatsOverview userId={user?.id} />
                                </View>

                                <View style={[styles.classicSection, { marginBottom: 100 }]}>
                                    <ThemedText style={styles.sectionTitle}>Records & History</ThemedText>
                                    <PrSection userId={user?.id} />
                                </View>
                            </>
                        ) : (
                            <>
                                {/* NUTRITION MODE WIDGETS */}
                                <View style={{ paddingHorizontal: 15, marginBottom: 15 }}>
                                    <MacroPillGrid stats={nutritionStats} targets={macroTargets} />
                                </View>

                                <View style={styles.bentoGrid}>
                                    <BentoBox style={styles.tile2x1} title="Water Tank">
                                        <WaterTracker
                                            glasses={nutritionStats.water}
                                            onSetGlasses={setWaterAmount}
                                            goalMl={3000}
                                        />
                                    </BentoBox>
                                </View>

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
                                                    <ThemedText style={styles.goalText}>{goal.title} ({goal.unit})</ThemedText>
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

                <SmartFAB mode={dashboardMode} />

                <GoalUpdateModal
                    visible={updateModalVisible}
                    goal={selectedGoal}
                    onClose={() => setUpdateModalVisible(false)}
                    onUpdate={loadDashboardData}
                />

                <RoutineBuilder
                    visible={routineBuilderVisible}
                    onClose={() => setRoutineBuilderVisible(false)}
                    userId={user?.id || ''}
                />

                <Modal visible={exerciseLibraryVisible} animationType="slide">
                    <View style={{ flex: 1, backgroundColor: useThemeColor({}, 'background') }}>
                        <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
                            <Pressable onPress={() => setExerciseLibraryVisible(false)}>
                                <IconSymbol name="xmark" size={24} color={useThemeColor({}, 'text')} />
                            </Pressable>
                            <ThemedText style={styles.modalTitle}>Exercise Library</ThemedText>
                            <View style={{ width: 24 }} />
                        </View>
                        <ExerciseLibrary />
                    </View>
                </Modal>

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
    proGrid: {
        gap: 16,
        paddingHorizontal: 15,
    },
    briefingContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 16,
        paddingHorizontal: 20, // Adjusted from 4 to 20 for consistency with other padding
    },
    briefingText: {
        fontSize: 13,
        fontWeight: '700',
        opacity: 0.8,
    },
    irregularGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    gridColumn: {
        flex: 1,
        gap: 12,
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
        width: '100%',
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
        height: 220,
        justifyContent: 'center',
    },
    tile2x2_long: {
        width: '100%',
        height: 312,
    },
    tileSub: {
        fontSize: 12,
        fontWeight: '700',
    },
    passiveLogContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    classicSection: {
        marginTop: 40,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    toolGrid: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 12,
    },
    toolCard: {
        flex: 1,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    toolText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '900',
        paddingHorizontal: 5,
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
    miniHeatmap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    miniHeatmapText: {
        fontSize: 14,
        fontWeight: '900',
        marginTop: 8,
    },
    miniHeatmapSub: {
        fontSize: 10,
        opacity: 0.5,
        fontWeight: '600',
    },
    bentoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
});
