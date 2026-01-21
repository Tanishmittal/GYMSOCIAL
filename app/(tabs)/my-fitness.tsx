import { GoalUpdateModal } from '@/components/myfitness/goal-update-modal';
import { NewGoalModal } from '@/components/myfitness/new-goal-modal';
import { PrSection } from '@/components/myfitness/pr-section';
import { StatsOverview } from '@/components/myfitness/stats-overview';
import { WeeklySplit } from '@/components/myfitness/weekly-split';
import { WorkoutHeatmap } from '@/components/myfitness/workout-heatmap';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleProp, StyleSheet, TouchableOpacity, View, ViewStyle, useWindowDimensions } from 'react-native';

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


import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { useEffect, useState } from 'react';

export default function MyFitnessScreen() {
    const router = useRouter();
    const { user } = useAuth();
    const { width } = useWindowDimensions();
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const [nutritionStats, setNutritionStats] = useState({ calories: 0, water: 0 });
    const [fatigue, setFatigue] = useState<{ label: string; value: number }[]>([]);
    const [goals, setGoals] = useState<{ id: string; title: string; target_value: number; current_value: number; unit: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [newGoalModalVisible, setNewGoalModalVisible] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<any>(null);

    const loadDashboardData = async () => {
        if (!user) return;
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];

        try {
            const [nutritionRes, fatigueRes, goalsRes] = await Promise.all([
                NutritionService.getDailyStats(user.id, today),
                FitnessService.getMuscleFatigue(user.id),
                FitnessService.getUserGoals(user.id)
            ]);

            if (nutritionRes.data) {
                setNutritionStats({
                    calories: nutritionRes.data.calories,
                    water: 1.8 // Placeholder until water logs are in DB
                });
            }

            if (fatigueRes.data) {
                setFatigue(fatigueRes.data);
            }

            if (goalsRes.data) {
                setGoals(goalsRes.data as any);
            }
        } catch (err) {
            console.error('Error loading dashboard data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboardData();
    }, [user]);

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
                        <ThemedText style={styles.tileSub}>{nutritionStats.water} / 3L</ThemedText>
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

                    {/* 4. Weekly Plan Widget (New location) */}
                    <View style={{ width: '100%', marginTop: 10 }}>
                        <WeeklySplit userId={user?.id} />
                    </View>

                    {/* 5. Muscle Fatigue Radar (2x1) */}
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

                    {/* 6. Active Goals */}
                    <BentoBox style={styles.tile2x1}>
                        <View style={styles.goalHeaderRow}>
                            <ThemedText style={styles.bentoTitle}>ACTIVE GOALS</ThemedText>
                            <TouchableOpacity style={styles.addGoalBtn} onPress={() => setNewGoalModalVisible(true)}>
                                <Ionicons name="add-circle" size={24} color={primaryColor} />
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
});
