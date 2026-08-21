import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { AddMealModal } from '@/widgets/nutrition/add-meal-modal';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { CommandBar } from './_widgets/command-bar';
import { ConsistencyMatrix } from './_widgets/consistency-matrix';
import { GoalUpdateModal } from './_widgets/goal-update-modal';
import { LogWorkoutModal } from './_widgets/log-workout-modal';
import { NewGoalModal } from './_widgets/new-goal-modal';
import { PrSection } from './_widgets/pr-section';
import { StatsOverview } from './_widgets/stats-overview';
import { VitalSignCard } from './_widgets/vital-sign-card';
import { WeeklySplit } from './_widgets/weekly-split';
import { ExerciseLibrary } from './exercise-library/ExerciseLibrary';
import { MyFitnessSetup } from './MyFitnessSetup';
import { RoutineBuilder } from './routine-builder/RoutineBuilder';
import { useMyFitnessPage } from './useMyFitnessPage';

interface BentoBoxProps {
    children: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    title?: string;
    action?: React.ReactNode;
}

const BentoBox = ({ children, style, title, action }: BentoBoxProps) => {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    return (
        <View style={[styles.bentoBox, { backgroundColor: cardColor, borderColor }, style]}>
            {(title || action) && (
                <View style={styles.boxHeader}>
                    {title && <ThemedText style={styles.bentoTitle}>{title}</ThemedText>}
                    {action}
                </View>
            )}
            {children}
        </View>
    );
};

export function MyFitnessPage() {
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardColor = useThemeColor({}, 'card');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const {
        user,
        nutritionStats,
        goals,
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
    } = useMyFitnessPage();

    const kcalLeft = calorieTarget - nutritionStats.calories;
    const briefing = `${kcalLeft > 0 ? `${kcalLeft} kcal remaining for today.` : 'on track with targets!'}`;

    const [routineBuilderVisible, setRoutineBuilderVisible] = React.useState(false);
    const [exerciseLibraryVisible, setExerciseLibraryVisible] = React.useState(false);
    const [logWorkoutModalVisible, setLogWorkoutModalVisible] = React.useState(false);
    const [addMealModalVisible, setAddMealModalVisible] = React.useState(false);
    const [prefilledWorkout, setPrefilledWorkout] = React.useState<{ title: string; exercises: string[] } | null>(null);

    // Live streak calculated from heatmap
    const streak = useMemo(() => {
        let count = 0;
        const sorted = [...(heatmap || [])].sort((a, b) => b.date.localeCompare(a.date));
        for (const d of sorted) {
            if (d.score > 0) count++;
            else break;
        }
        return count;
    }, [heatmap]);

    if (!isProfileComplete && !loading) {
        return <MyFitnessSetup userId={user?.id || ''} onComplete={loadDashboardData} />;
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={{ flex: 1 }}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {/* Header with Live Streak Badge */}
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <ThemedText type="title" style={styles.headerTitle}>MyFitness</ThemedText>
                            <ThemedText style={{ color: secondaryText }}>Athlete Command Center</ThemedText>
                        </View>
                        <View style={[styles.streakBadge, { backgroundColor: isDark ? '#261F12' : '#FEF3F2', borderColor: '#F0443840' }]}>
                            <IconSymbol name="flame.fill" size={14} color="#F04438" />
                            <ThemedText style={styles.streakText}>{streak} Day Streak</ThemedText>
                        </View>
                    </View>

                    {/* 1. ATHLETE HERO CARD (Weight, Height, Age, BMI + Calories, Macros & Water) */}
                    <VitalSignCard
                        profile={profile}
                        briefing={briefing}
                        nutritionStats={nutritionStats}
                        calorieTarget={calorieTarget}
                        macroTargets={macroTargets}
                        onAddWater={incrementWater}
                        onMinusWater={decrementWater}
                        onUpdate={loadDashboardData}
                    />

                    {/* 2. ZERO-SCROLL 6 BUTTONS COMMAND GRID (3 in Row 1, 3 in Row 2) */}
                    <CommandBar
                        onAddWater={incrementWater}
                        onNewMeal={() => setAddMealModalVisible(true)}
                        onStartWorkout={() => {
                            setPrefilledWorkout(null);
                            setLogWorkoutModalVisible(true);
                        }}
                        onCreateRoutine={() => setRoutineBuilderVisible(true)}
                        onExerciseLibrary={() => setExerciseLibraryVisible(true)}
                        onCreateGoal={() => setNewGoalModalVisible(true)}
                    />

                    {/* 3. ACTIVE SPLIT (7-Day Zero-Scroll Routine & 1-Tap Log) */}
                    <BentoBox title="ACTIVE SPLIT">
                        <WeeklySplit
                            userId={user?.id}
                            onLogWorkoutDay={(data) => {
                                setPrefilledWorkout(data);
                                setLogWorkoutModalVisible(true);
                            }}
                        />
                    </BentoBox>

                    {/* 4. ACTIVE GOALS */}
                    <BentoBox
                        title="ACTIVE GOALS"
                        action={
                            goals.length > 0 ? (
                                <TouchableOpacity style={styles.addGoalBtn} onPress={() => setNewGoalModalVisible(true)}>
                                    <IconSymbol name="plus.circle.fill" size={20} color={primaryColor} />
                                </TouchableOpacity>
                            ) : null
                        }
                    >
                        {goals.length === 0 ? (
                            <View style={styles.emptyGoalBox}>
                                <ThemedText style={[styles.emptyGoalText, { color: secondaryText }]}>
                                    Track target weight, body fat, or PR milestones.
                                </ThemedText>
                                <TouchableOpacity
                                    style={[styles.createGoalBtn, { backgroundColor: isDark ? '#262626' : '#F2F4F7', borderColor }]}
                                    onPress={() => setNewGoalModalVisible(true)}
                                    activeOpacity={0.7}
                                >
                                    <IconSymbol name="plus.circle.fill" size={16} color={primaryColor} />
                                    <ThemedText style={[styles.createGoalBtnText, { color: primaryColor }]}>
                                        Create Goal
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={{ gap: 10 }}>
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
                                <TouchableOpacity
                                    style={[styles.createGoalBtnSecondary, { borderColor }]}
                                    onPress={() => setNewGoalModalVisible(true)}
                                    activeOpacity={0.7}
                                >
                                    <IconSymbol name="plus" size={14} color={primaryColor} />
                                    <ThemedText style={[styles.createGoalBtnText, { color: primaryColor }]}>
                                        Add Another Goal
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        )}
                    </BentoBox>

                    {/* 5. PERFORMANCE & RECORDS HUB */}
                    <BentoBox title="PERFORMANCE & RECORDS">
                        <StatsOverview userId={user?.id} />
                        <View style={{ marginTop: 16 }}>
                            <PrSection userId={user?.id} />
                        </View>
                        <TouchableOpacity
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginTop: 14,
                                paddingVertical: 12,
                                paddingHorizontal: 14,
                                borderRadius: 12,
                                borderWidth: 1,
                                borderColor: borderColor,
                                backgroundColor: cardColor,
                            }}
                            onPress={() => router.push('/(tabs)/arena')}
                            activeOpacity={0.7}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <IconSymbol name="trophy.fill" size={16} color={primaryColor} />
                                <ThemedText style={{ fontSize: 13, fontWeight: '700' }}>
                                    Join Community Challenges & Meets
                                </ThemedText>
                            </View>
                            <ThemedText style={{ fontSize: 12, fontWeight: '700', color: primaryColor }}>
                                Open Arena →
                            </ThemedText>
                        </TouchableOpacity>
                    </BentoBox>

                    {/* 6. CONSISTENCY MATRIX (28-Day Habit Map) */}
                    <View style={{ marginTop: 2 }}>
                        <ConsistencyMatrix data={heatmap} />
                    </View>
                </ScrollView>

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
                    <View style={{ flex: 1, backgroundColor: bgColor }}>
                        <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
                            <Pressable onPress={() => setExerciseLibraryVisible(false)}>
                                <IconSymbol name="xmark" size={24} color={textColor} />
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

                <LogWorkoutModal
                    visible={logWorkoutModalVisible}
                    initialWorkout={prefilledWorkout}
                    onClose={() => {
                        setLogWorkoutModalVisible(false);
                        setPrefilledWorkout(null);
                    }}
                    onSaved={loadDashboardData}
                />

                <AddMealModal
                    visible={addMealModalVisible}
                    onClose={() => setAddMealModalVisible(false)}
                    onSuccess={loadDashboardData}
                />
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        padding: 16,
        paddingTop: 8,
        gap: 16,
        paddingBottom: 96,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
    },
    streakBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
    },
    streakText: {
        fontSize: 12,
        fontWeight: '800',
        color: '#F04438',
    },
    bentoBox: {
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
    },
    boxHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    bentoTitle: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.8,
        opacity: 0.6,
    },
    addGoalBtn: {
        padding: 2,
    },
    emptyGoalBox: {
        alignItems: 'center',
        paddingVertical: 12,
        gap: 10,
    },
    emptyGoalText: {
        fontSize: 13,
        textAlign: 'center',
    },
    createGoalBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
    },
    createGoalBtnSecondary: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderStyle: 'dashed',
        marginTop: 4,
    },
    createGoalBtnText: {
        fontSize: 12,
        fontWeight: '800',
    },
    goalItem: {
        gap: 6,
    },
    goalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    goalText: {
        fontSize: 13,
        fontWeight: '700',
    },
    goalPercent: {
        fontSize: 12,
        fontWeight: '800',
        opacity: 0.6,
    },
    goalProgressBase: {
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(150, 150, 150, 0.2)',
        overflow: 'hidden',
    },
    goalProgressFill: {
        height: '100%',
        borderRadius: 3,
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
        fontSize: 17,
        fontWeight: '700',
    },
});
