import { useAuth } from '@/services/auth-context';
import { goalPercent, trackingStreak, PlannedWorkout } from '@/utils/fitness-progress';
import { useRouter } from 'expo-router';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { AddMealModal } from '@/widgets/nutrition/add-meal-modal';
import React, { useMemo } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityLogWidget } from './_widgets/activity-log-widget';
import { CommandBar } from './_widgets/command-bar';
import { GoalUpdateModal } from './_widgets/goal-update-modal';
import { LogWorkoutModal } from './_widgets/log-workout-modal';
import { NewGoalModal } from './_widgets/new-goal-modal';
import { SelectSplitModal } from './_widgets/select-split-modal';
import { VitalSignCard } from './_widgets/vital-sign-card';
import { WeeklySplit } from './_widgets/weekly-split';
import { ExerciseDetailModal } from './_widgets/exercise-detail-modal';
import { WorkoutHistoryModal } from './_widgets/workout-history-modal';
import { FitnessService } from '@/services/fitness.service';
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
    const { user } = useAuth();
    return <FitnessDashboard key={user?.id ?? 'guest'} />;
}

function FitnessDashboard() {
    const insets = useSafeAreaInsets();
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const {
        user, loadError, revision, refreshActivity, confirmedWaterMl,
        nutritionStats,
        goals,
        refreshGoals, goalsError, refreshNutrition, nutritionError, nutritionReady,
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

    // Live streak calculated from heatmap
    const streak = useMemo(() => {
        const latest = heatmap[heatmap.length - 1];
        if (latest?.prior_streak != null) return latest.prior_streak + Number(latest.score > 0);
        return trackingStreak([...heatmap].sort((a, b) => b.date.localeCompare(a.date)).map(day => day.score));
    }, [heatmap]);

    const briefing = useMemo(() => {
        const kcalLeft = calorieTarget - nutritionStats.calories;
        const proteinLeft = (macroTargets.protein || 150) - nutritionStats.protein;

        if (streak >= 3 && kcalLeft > 0) {
            return `🔥 ${streak}-day streak active! ${kcalLeft} kcal & ${Math.max(0, proteinLeft)}g protein remaining.`;
        } else if (kcalLeft <= 0) {
            return `🎯 Daily calorie target achieved! Focus on recovery & hydration.`;
        } else if (proteinLeft > 30) {
            return `💪 ${proteinLeft}g protein left to hit target today.`;
        } else {
            return `⚡ ${kcalLeft} kcal remaining for today.`;
        }
    }, [calorieTarget, nutritionStats, macroTargets, streak]);

    const router = useRouter();
    const [section, setSection] = React.useState('Today');
    const [sessionId, setSessionId] = React.useState<string>();
    const [routineBuilderVisible, setRoutineBuilderVisible] = React.useState(false);
    const [exerciseLibraryVisible, setExerciseLibraryVisible] = React.useState(false);
    const [workoutHistoryModalVisible, setWorkoutHistoryModalVisible] = React.useState(false);
    const [addMealModalVisible, setAddMealModalVisible] = React.useState(false);
    const [selectSplitModalVisible, setSelectSplitModalVisible] = React.useState(false);
    const [weeklySplitVersion, setWeeklySplitVersion] = React.useState(0);
    const [selectedDetailExerciseName, setSelectedDetailExerciseName] = React.useState<string | null>(null);
    const [prefilledWorkout, setPrefilledWorkout] = React.useState<PlannedWorkout | null | undefined>(undefined);

    const [goalTab, setGoalTab] = React.useState<'active' | 'completed'>('active');

    const activeGoals = React.useMemo(() => (goals || []).filter((g: any) => !g.is_completed), [goals]);
    const completedGoals = React.useMemo(() => (goals || []).filter((g: any) => g.is_completed), [goals]);
    const displayedGoals = goalTab === 'active' ? activeGoals : completedGoals;

    if (!loading && !user) return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: bgColor }}>
            <ThemedText type="link" accessibilityRole="button" onPress={() => router.replace('/(auth)/login')}>
                Sign in to view MyFitness
            </ThemedText>
        </View>
    );

    if (loadError && !profile) return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: bgColor }}>
            <ThemedText>Could not load your fitness profile.</ThemedText>
            <ThemedText type="link" accessibilityRole="button" onPress={loadDashboardData}>Try again</ThemedText>
        </View>
    );
    if (isProfileComplete === null || (loading && !profile)) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: bgColor }}>
                <ActivityIndicator size="large" color={primaryColor} />
            </View>
        );
    }

    if (!isProfileComplete) {
        return <MyFitnessSetup userId={user?.id || ''} onComplete={loadDashboardData} />;
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={{ flex: 1 }}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.scrollContent,
                        {
                            paddingTop: Math.max(insets.top, 16) + 8,
                            paddingBottom: Math.max(insets.bottom, 16) + 80,
                        },
                    ]}
                >
                    {/* Header with Live Streak Badge */}
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <ThemedText type="title" style={styles.headerTitle}>MyFitness</ThemedText>
                            <ThemedText style={{ color: secondaryText }}>Daily overview</ThemedText>
                        </View>
                        {heatmap.length > 0 && <View style={[styles.streakBadge, { backgroundColor: isDark ? '#261F12' : '#FEF3F2', borderColor: '#F0443840' }]}>
                            <IconSymbol name="flame.fill" size={14} color="#F04438" />
                            <ThemedText style={styles.streakText}>{streak}-day tracking streak</ThemedText>
                        </View>}
                    </View>

                    {/* 1. ATHLETE HERO CARD (Weight, Height, Age, BMI + Calories, Macros & Water) */}
                    <View style={{ flexDirection: 'row', marginBottom: 16, borderRadius: 15, padding: 4, backgroundColor: borderColor }}>
                        {['Today', 'Training', 'Progress'].map(label => (
                            <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: section === label }}
                                onPress={() => setSection(label)}
                                style={{ flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: 12,
                                    backgroundColor: section === label ? textColor : 'transparent' }}>
                                <ThemedText style={{ fontWeight: '700', color: section === label ? bgColor : textColor }}>{label}</ThemedText>
                            </Pressable>
                        ))}
                    </View>
                    {loadError && (
                        <Pressable accessibilityRole="button" onPress={loadDashboardData} style={{ minHeight: 44, justifyContent: 'center' }}>
                            <ThemedText type="link">Could not refresh. Retry</ThemedText>
                        </Pressable>
                    )}
                    {section === 'Today' && nutritionError && (
                        <Pressable accessibilityRole="button" onPress={refreshNutrition} style={{ paddingVertical: 12 }}>
                            <ThemedText type="link">Nutrition unavailable. Retry</ThemedText>
                        </Pressable>
                    )}
                    {section === 'Today' && <VitalSignCard
                        profile={profile}
                        briefing={nutritionReady ? briefing : undefined}
                        nutritionReady={nutritionReady}
                        nutritionStats={nutritionStats}
                        calorieTarget={calorieTarget}
                        macroTargets={macroTargets}
                        onAddWater={incrementWater}
                        onMinusWater={decrementWater}
                        onUpdate={loadDashboardData}
                    />}

                    {/* 2. ZERO-SCROLL 6 BUTTONS COMMAND GRID (3 in Row 1, 3 in Row 2) */}
                    {section === 'Today' && <Pressable accessibilityRole="button" style={{ paddingVertical: 12 }}
                        onPress={() => router.push('/log-nutrition')}>
                        <ThemedText type="link">View daily nutrition</ThemedText>
                    </Pressable>}
                    {section !== 'Progress' && <>
                    <CommandBar
                        onNewMeal={() => setAddMealModalVisible(true)}
                        onStartWorkout={() => setPrefilledWorkout(null)}
                        onCreateRoutine={() => setRoutineBuilderVisible(true)}
                        onExerciseLibrary={() => setExerciseLibraryVisible(true)}
                        onCreateGoal={() => setNewGoalModalVisible(true)}
                        onHistory={() => { setSessionId(undefined); setWorkoutHistoryModalVisible(true); }}
                    />

                    {/* 3. active routine (7-Day Zero-Scroll Routine & 1-Tap Log) */}
                    <BentoBox
                        title="ACTIVE ROUTINE"
                        action={
                            <View style={styles.routineActionsRow}>
                                <TouchableOpacity
                                    style={styles.refreshSplitBtn}
                                    onPress={() => setWeeklySplitVersion((v) => v + 1)}
                                    activeOpacity={0.7}
                                    accessibilityRole="button"
                                    accessibilityLabel="Refresh active routine exercises"
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <IconSymbol name="arrow.clockwise" size={14} color={primaryColor} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.changeSplitBtn}
                                    onPress={() => setSelectSplitModalVisible(true)}
                                    activeOpacity={0.7}
                                    hitSlop={8}
                                >
                                    <IconSymbol name="sparkles" size={13} color={primaryColor} />
                                    <ThemedText style={[styles.changeSplitBtnText, { color: primaryColor }]}>Manage</ThemedText>
                                </TouchableOpacity>
                            </View>
                        }
                    >
                        <WeeklySplit
                            key={`weekly-split-${weeklySplitVersion}`}
                            userId={user?.id}
                            onLogWorkoutDay={setPrefilledWorkout}
                            onSelectExerciseDetail={(exName) => {
                                setSelectedDetailExerciseName(exName);
                            }}
                        />
                    </BentoBox>

                    </>}
                    {section === 'Progress' && <>
                    {/* 4. GOALS */}
                    <BentoBox
                        title="GOALS"
                        action={
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <View style={styles.goalTabHeader}>
                                    <TouchableOpacity
                                        style={[
                                            styles.goalTabBtn,
                                            goalTab === 'active' && { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)' }
                                        ]}
                                        onPress={() => setGoalTab('active')}
                                        activeOpacity={0.7}
                                    >
                                        <ThemedText style={[
                                            styles.goalTabBtnText,
                                            { color: goalTab === 'active' ? primaryColor : secondaryText }
                                        ]}>
                                            Active ({activeGoals.length})
                                        </ThemedText>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[
                                            styles.goalTabBtn,
                                            goalTab === 'completed' && { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)' }
                                        ]}
                                        onPress={() => setGoalTab('completed')}
                                        activeOpacity={0.7}
                                    >
                                        <ThemedText style={[
                                            styles.goalTabBtnText,
                                            { color: goalTab === 'completed' ? '#12B76A' : secondaryText }
                                        ]}>
                                            Completed ({completedGoals.length})
                                        </ThemedText>
                                    </TouchableOpacity>
                                </View>
                                <TouchableOpacity style={styles.addGoalBtn} onPress={() => setNewGoalModalVisible(true)} hitSlop={10}>
                                    <IconSymbol name="plus.circle.fill" size={20} color={primaryColor} />
                                </TouchableOpacity>
                            </View>
                        }
                    >
                        {goalsError ? (
                            <Pressable accessibilityRole="button" onPress={refreshGoals} style={{ paddingVertical: 12 }}>
                                <ThemedText type="link">Goals unavailable. Retry</ThemedText>
                            </Pressable>
                        ) : displayedGoals.length === 0 ? (
                            <View style={styles.emptyGoalBox}>
                                <ThemedText style={[styles.emptyGoalText, { color: secondaryText }]}>
                                    {goalTab === 'active'
                                        ? 'No active goals right now. Track weight, body fat, or strength PR milestones.'
                                        : 'No completed goals yet. Keep crushing your targets!'}
                                </ThemedText>
                                {goalTab === 'active' && (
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
                                )}
                            </View>
                        ) : (
                            <View style={{ gap: 10 }}>
                                {displayedGoals.map((goal: any) => {
                                    const percent = goalPercent(Number(goal.start_value || 0), Number(goal.current_value), Number(goal.target_value));
                                    const isCompleted = goal.is_completed;
                                    return (
                                        <View key={goal.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <Pressable
                                                style={[styles.goalItem, { flex: 1 }]}
                                                onPress={() => {
                                                    setSelectedGoal(goal);
                                                    setUpdateModalVisible(true);
                                                }}
                                            >
                                                <View style={styles.goalHeader}>
                                                    <ThemedText style={styles.goalText}>
                                                        {goal.title || goal.goal_type || 'Goal'} {goal.unit ? `(${goal.unit})` : ''}
                                                    </ThemedText>
                                                    <ThemedText style={[styles.goalPercent, isCompleted && { color: '#12B76A', opacity: 1 }]}>
                                                        {isCompleted ? '✓ Done' : `${percent}%`}
                                                    </ThemedText>
                                                </View>
                                                <ThemedText style={{ color: secondaryText, fontSize: 13 }}>
                                                    {Number(Number(goal.current_value).toFixed(2))} / {goal.target_value} {goal.unit}
                                                </ThemedText>
                                                <View style={styles.goalProgressBase}>
                                                    <View style={[styles.goalProgressFill, { width: `${Math.min(100, Math.max(0, percent))}%`, backgroundColor: isCompleted ? '#12B76A' : primaryColor }]} />
                                                </View>
                                            </Pressable>
                                            <TouchableOpacity
                                                style={{ padding: 8, marginLeft: 4 }}
                                                onPress={() => {
                                                    Alert.alert(
                                                        "Delete Goal",
                                                        `Are you sure you want to delete "${goal.title || 'this goal'}"?`,
                                                        [
                                                            { text: "Cancel", style: "cancel" },
                                                            {
                                                                text: "Delete",
                                                                style: "destructive",
                                                                onPress: async () => {
                                                                    if (!goal?.id) return;
                                                                    const { error } = await FitnessService.deleteGoal(goal.id);
                                                                    if (error) {
                                                                        Alert.alert("Error", error.message || "Failed to delete goal.");
                                                                    }
                                                                    void refreshGoals();
                                                                }
                                                            }
                                                        ]
                                                    );
                                                }}
                                            >
                                                <IconSymbol name="trash" size={16} color="#F04438" />
                                            </TouchableOpacity>
                                        </View>
                                    );
                                })}
                                {goalTab === 'active' && (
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
                                )}
                            </View>
                        )}
                    </BentoBox>


                    </>}
                    {/* 6. ACTIVITY LOG FEED WIDGET (Includes Lean 1-Row Consistency Matrix under 'All') */}
                    {section !== 'Training' && <ActivityLogWidget
                        showConsistency={section === 'Progress'}
                        userId={user?.id}
                        heatmap={heatmap}
                        calorieTarget={calorieTarget}
                        revision={String(revision)}
                        waterMl={confirmedWaterMl}
                        onSelectWorkoutHistory={(id) => { setSessionId(id); setWorkoutHistoryModalVisible(true); }}
                    />}
                </ScrollView>

                <WorkoutHistoryModal key={sessionId || "all"} sessionId={sessionId}
                    visible={workoutHistoryModalVisible}
                    onClose={() => setWorkoutHistoryModalVisible(false)}
                    userId={user?.id || ''}
                />

                <GoalUpdateModal
                    visible={updateModalVisible}
                    goal={selectedGoal}
                    onClose={() => setUpdateModalVisible(false)}
                    onUpdate={refreshGoals}
                />

                {routineBuilderVisible && <RoutineBuilder
                    visible
                    onClose={() => setRoutineBuilderVisible(false)}
                    userId={user?.id || ''}
                    onSuccess={() => { setWeeklySplitVersion(v => v + 1); }}
                />}

                <SelectSplitModal
                    visible={selectSplitModalVisible}
                    onClose={() => setSelectSplitModalVisible(false)}
                    userId={user?.id || ''}
                    onSelectRoutine={(routine) => {
                        setWeeklySplitVersion((prev) => prev + 1);
                    }}
                    onCreateNewRoutine={() => setRoutineBuilderVisible(true)}
                />

                <Modal visible={exerciseLibraryVisible} animationType="slide" onRequestClose={() => setExerciseLibraryVisible(false)}>
                    <View style={{ flex: 1, backgroundColor: bgColor, paddingTop: insets.top }}>
                        <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
                            <Pressable onPress={() => setExerciseLibraryVisible(false)} hitSlop={12}>
                                <IconSymbol name="xmark" size={22} color={textColor} />
                            </Pressable>
                            <ThemedText style={styles.modalTitle}>Exercise Library</ThemedText>
                            <View style={{ width: 22 }} />
                        </View>
                        <ExerciseLibrary />
                    </View>
                </Modal>

                <ExerciseDetailModal
                    visible={!!selectedDetailExerciseName}
                    onClose={() => setSelectedDetailExerciseName(null)}
                    exerciseName={selectedDetailExerciseName}
                />

                <NewGoalModal
                    visible={newGoalModalVisible}
                    userId={user?.id || ''}
                    onClose={() => setNewGoalModalVisible(false)}
                    onCreated={() => {
                        setGoalTab('active');
                        void refreshGoals();
                    }}
                />

                {prefilledWorkout !== undefined && <LogWorkoutModal
                    visible
                    initialWorkout={prefilledWorkout}
                    onClose={() => setPrefilledWorkout(undefined)}
                    onSaved={() => { void refreshActivity(); void refreshGoals(); }}
                />}

                <AddMealModal
                    visible={addMealModalVisible}
                    onClose={() => setAddMealModalVisible(false)}
                    onSuccess={() => { void refreshActivity(); void refreshNutrition(); }}
                />
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingHorizontal: 16,
        gap: 16,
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
    goalTabHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(150, 150, 150, 0.1)',
        borderRadius: 8,
        padding: 2,
        gap: 2,
    },
    goalTabBtn: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    goalTabBtnText: {
        fontSize: 11,
        fontWeight: '700',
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
    routineActionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    refreshSplitBtn: {
        width: 28,
        height: 28,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(127, 86, 217, 0.1)',
    },
    changeSplitBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        backgroundColor: 'rgba(127, 86, 217, 0.1)',
    },
    changeSplitBtnText: {
        fontSize: 12,
        fontWeight: '700',
    },
});
