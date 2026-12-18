import { useDailyWater } from '@/hooks/use-daily-water';
import { useLocalDay } from '@/hooks/use-local-day';
import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { FitnessCalculator } from '@/utils/fitness-calculator.util';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

type UserGoal = any;

export interface FatigueData {
    label: string;
    value: number;
}

export interface HeatmapDay {
    date: string;
    workouts: boolean;
    nutrition: boolean;
    water: boolean;
    score: number;
}

export interface NutritionStats {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    water: number;
}

export function useMyFitnessPage() {
    const { user, loading: authLoading } = useAuth();
    const today = useLocalDay();
    const { waterMl, adjustWater } = useDailyWater(user?.id, today);
    const [readiness, setReadiness] = useState(100);
    const [loading, setLoading] = useState(true);
    const [nutritionStats, setNutritionStats] = useState<NutritionStats>({ calories: 0, protein: 0, carbs: 0, fats: 0, water: 0 });
    const [fatigue, setFatigue] = useState<FatigueData[]>([]);
    const [goals, setGoals] = useState<UserGoal[]>([]);
    const [isProfileComplete, setIsProfileComplete] = useState<boolean | null>(null);
    const [calorieTarget, setCalorieTarget] = useState(2000); // Default
    const [macroTargets, setMacroTargets] = useState({ protein: 150, carbs: 200, fats: 60 });
    const [profile, setProfile] = useState<any>(null);
    const [heatmap, setHeatmap] = useState<HeatmapDay[]>([]);

    // UI States
    const [updateModalVisible, setUpdateModalVisible] = useState(false);
    const [newGoalModalVisible, setNewGoalModalVisible] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState<UserGoal | null>(null);

    const loadDashboardData = useCallback(async () => {
        if (!user) return;
        setLoading(true);

        try {
            const [profileRes, nutritionRes, fatigueRes, goalsRes, heatmapRes] = await Promise.all([
                ProfileService.getProfile(user.id),
                NutritionService.getDailyStats(user.id, today),
                FitnessService.getMuscleFatigue(user.id),
                FitnessService.getUserGoals(user.id),
                FitnessService.getActivityHeatmap(user.id)
            ]);

            if (profileRes.data) {
                const p = profileRes.data;
                setProfile(p);
                const complete = !!(p.age && p.height && p.weight);
                setIsProfileComplete(complete);

                if (complete) {
                    const bmr = FitnessCalculator.calculateBMR(p.weight!, p.height!, p.age!, p.gender || 'male');
                    const tdee = FitnessCalculator.calculateTDEE(bmr, p.activityLevel || 'moderate');
                    const suggestions = FitnessCalculator.suggestMacros(tdee, p.fitnessGoal || 'maintenance', p.weight!);
                    setCalorieTarget(suggestions.calories);
                    setMacroTargets({
                        protein: suggestions.protein,
                        carbs: suggestions.carbs,
                        fats: suggestions.fats
                    });
                }
            } else {
                setIsProfileComplete(false);
            }

            if (nutritionRes.data) {
                setNutritionStats((prev) => ({
                    ...prev,
                    calories: nutritionRes.data?.calories || 0,
                    protein: nutritionRes.data?.protein || 0,
                    carbs: nutritionRes.data?.carbs || 0,
                    fats: nutritionRes.data?.fats || 0,
                }));
            }

            if (fatigueRes.data) {
                setFatigue(fatigueRes.data);
                const avgRecovery = fatigueRes.data.reduce((acc: number, curr: FatigueData) => acc + curr.value, 0) / fatigueRes.data.length;
                setReadiness(Math.round(avgRecovery || 100));
            }

            setGoals(goalsRes.data || []);

            if (heatmapRes?.data) {
                setHeatmap(heatmapRes.data as HeatmapDay[]);
            }
        } catch (err) {
            console.error('Error loading dashboard data:', err);
        } finally {
            setLoading(false);
        }
    }, [user, today]);

    useFocusEffect(useCallback(() => {
        if (authLoading || !user) return;
        const pendingLoad = setTimeout(() => { void loadDashboardData(); }, 0);
        return () => clearTimeout(pendingLoad);
    }, [authLoading, user, loadDashboardData]));

    return {
        user,
        nutritionStats: { ...nutritionStats, water: waterMl / 1000 },
        fatigue,
        goals,
        setGoals,
        readiness,
        calorieTarget,
        macroTargets,
        profile,
        heatmap,
        loading: authLoading || Boolean(user && loading),
        isProfileComplete: user ? isProfileComplete : authLoading ? null : false,
        updateModalVisible,
        setUpdateModalVisible,
        newGoalModalVisible,
        setNewGoalModalVisible,
        selectedGoal,
        setSelectedGoal,
        loadDashboardData,
        incrementWater: () => adjustWater(250),
        decrementWater: () => adjustWater(-250),
    };
}
