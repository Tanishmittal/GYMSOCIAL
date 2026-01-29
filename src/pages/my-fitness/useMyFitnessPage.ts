import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { UserGoal } from '@/types';
import { useEffect, useState } from 'react';

export interface FatigueData {
    label: string;
    value: number;
}

export interface NutritionStats {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    water: number;
}

export function useMyFitnessPage() {
    const { user } = useAuth();
    const [readiness, setReadiness] = useState(100);
    const [loading, setLoading] = useState(false);
    const [nutritionStats, setNutritionStats] = useState<NutritionStats>({ calories: 0, protein: 0, carbs: 0, fats: 0, water: 0 });
    const [fatigue, setFatigue] = useState<FatigueData[]>([]);
    const [goals, setGoals] = useState<UserGoal[]>([]);

    // UI States
    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [newGoalModalVisible, setNewGoalModalVisible] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<UserGoal | null>(null);

    const loadDashboardData = async () => {
        if (!user) return;
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];

        try {
            const [nutritionRes, fatigueRes, goalsRes, metricsRes] = await Promise.all([
                NutritionService.getDailyStats(user.id, today),
                FitnessService.getMuscleFatigue(user.id),
                FitnessService.getUserGoals(user.id),
                NutritionService.getDailyMetrics(user.id, today)
            ]);

            if (nutritionRes.data) {
                setNutritionStats((prev) => ({
                    ...prev,
                    calories: nutritionRes.data?.calories || 0,
                    protein: nutritionRes.data?.protein || 0,
                    carbs: nutritionRes.data?.carbs || 0,
                    fats: nutritionRes.data?.fats || 0,
                }));
            }

            if (metricsRes.data) {
                setNutritionStats((prev) => ({
                    ...prev,
                    water: (metricsRes.data.water_intake || 0) / 1000
                }));
            }

            if (fatigueRes.data) {
                setFatigue(fatigueRes.data);
                const avgRecovery = fatigueRes.data.reduce((acc: number, curr: FatigueData) => acc + curr.value, 0) / fatigueRes.data.length;
                setReadiness(Math.round(avgRecovery || 100));
            }

            if (goalsRes.data) {
                setGoals(goalsRes.data as UserGoal[]);
            }
        } catch (err) {
            console.error('Error loading dashboard data:', err);
        } finally {
            setLoading(false);
        }
    };

    const updateWaterIntakeTotal = async (newTotalLiters: number) => {
        if (!user) return;
        const today = new Date().toISOString().split('T')[0];

        // Optimistic update
        setNutritionStats((prev) => ({
            ...prev,
            water: newTotalLiters
        }));

        // Calculate increment for the backend (which expects increment)
        // Actually, NutritionService.updateWaterIntake currently takes 'increment'
        // But we want to set absolute value if possible. 
        // Let's modify NutritionService to support absolute set if needed, 
        // OR just calculate the diff.
        const currentMl = (nutritionStats.water || 0) * 1000;
        const targetMl = newTotalLiters * 1000;
        const diff = targetMl - currentMl;

        await NutritionService.updateWaterIntake(user.id, today, diff);
    };

    const handleWaterUpdate = async (amountMl: number) => {
        await updateWaterIntakeTotal(Math.max(0, nutritionStats.water + (amountMl / 1000)));
    };

    useEffect(() => {
        loadDashboardData();
    }, [user]);

    return {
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
        incrementWater: () => handleWaterUpdate(250),
        decrementWater: () => handleWaterUpdate(-250),
        setWaterAmount: (liters: number) => updateWaterIntakeTotal(liters),
    };
}
