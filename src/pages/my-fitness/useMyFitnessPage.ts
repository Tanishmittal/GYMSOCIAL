import { useDailyWater } from '@/hooks/use-daily-water';
import { useLocalDay } from '@/hooks/use-local-day';
import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { FitnessCalculator } from '@/utils/fitness-calculator.util';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

type UserGoal = any;

export interface HeatmapDay {
    date: string;
    workouts: boolean;
    nutrition: boolean;
    water: boolean;
    score: number;
    prior_streak?: number;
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
    const { waterMl, confirmedWaterMl, adjustWater } = useDailyWater(user?.id, today);
    const [loadError, setLoadError] = useState(false);
    const [revision, setRevision] = useState(0);
    const [loading, setLoading] = useState(true);
    const [nutritionStats, setNutritionStats] = useState<NutritionStats>({ calories: 0, protein: 0, carbs: 0, fats: 0, water: 0 });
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

    const [nutritionError, setNutritionError] = useState(false);
    const [goalsError, setGoalsError] = useState(false);
    const requests = useRef({ dashboard: 0, heatmap: 0, goals: 0, nutrition: 0 });
    const refreshGoals = useCallback(async () => {
        if (!user) return;
        const id = ++requests.current.goals;
        try {
            const { data, error } = await FitnessService.getUserGoals(user.id);
            if (id !== requests.current.goals) return;
            if (error || !data) throw new Error('Goals unavailable');
            setGoals(data);
            setGoalsError(false);
        } catch {
            if (id === requests.current.goals) setGoalsError(true);
        }
    }, [user]);

    const [nutritionDay, setNutritionDay] = useState('');
    const refreshNutrition = useCallback(async () => {
        if (!user) return;
        const id = ++requests.current.nutrition;
        try {
            const { data, error } = await NutritionService.getDailyStats(user.id, today);
            if (id !== requests.current.nutrition) return;
            if (error || !data) throw new Error('Nutrition unavailable');
            setNutritionStats({ ...data, water: 0 });
            setNutritionDay(today);
            setNutritionError(false);
        } catch {
            if (id === requests.current.nutrition) setNutritionError(true);
        }
    }, [user, today]);

    const refreshActivity = useCallback(async (standalone = true) => {
        const id = ++requests.current.heatmap;
        try {
            const { data, error } = await FitnessService.getActivityHeatmap(today);
            if (id !== requests.current.heatmap) return;
            if (error || !data) throw new Error('Activity unavailable');
            setHeatmap(data);
        } catch {
            if (id === requests.current.heatmap) {
                setHeatmap([]);
                setLoadError(true);
            }
        } finally {
            if (standalone && id === requests.current.heatmap) setRevision(n => n + 1);
        }
    }, [today]);

    const loadDashboardData = useCallback(async () => {
        if (!user) return;
        const id = ++requests.current.dashboard;
        setLoading(true);
        setLoadError(false);

        try {
            const [profileRes] = await Promise.all([
                ProfileService.getMyFitnessProfile(user.id),
                refreshActivity(false),
                refreshNutrition(),
                refreshGoals(),
            ]);
            if (id !== requests.current.dashboard) return;

            if (profileRes.error || !profileRes.data) throw new Error('Profile unavailable');
            const p = profileRes.data;
            setProfile(p);
            const complete = !!(p.age && p.height && p.weight);
            setIsProfileComplete(complete);

            if (complete) {
                const bmr = FitnessCalculator.calculateBMR(p.weight!, p.height!, p.age!, p.gender || 'male');
                const tdee = FitnessCalculator.calculateTDEE(bmr, p.activityLevel || 'moderate');
                const suggestions = FitnessCalculator.suggestMacros(tdee, p.fitnessGoal || 'maintenance', p.weight!);
                setCalorieTarget(p.customCalorieTarget ?? suggestions.calories);
                setMacroTargets({
                    protein: p.customProteinTarget ?? suggestions.protein,
                    carbs: p.customCarbsTarget ?? suggestions.carbs,
                    fats: p.customFatsTarget ?? suggestions.fats,
                });
            }

        } catch (err) {
            if (id !== requests.current.dashboard) return;
            setLoadError(true);
            console.error('Error loading dashboard data:', err);
        } finally {
            if (id === requests.current.dashboard) {
                setRevision(n => n + 1);
                setLoading(false);
            }
        }
    }, [user, refreshActivity, refreshNutrition, refreshGoals]);

    useFocusEffect(useCallback(() => {
        if (authLoading || !user) return;
        const pendingLoad = setTimeout(() => { void loadDashboardData(); }, 0);
        return () => clearTimeout(pendingLoad);
    }, [authLoading, user, loadDashboardData]));

    return {
        user, loadError, revision, refreshActivity,
        nutritionStats: { ...nutritionStats, water: waterMl / 1000 },
        goals,
        refreshGoals, goalsError, refreshNutrition, nutritionError, nutritionReady: nutritionDay === today && !nutritionError,
        calorieTarget,
        macroTargets,
        profile,
        confirmedWaterMl,
        heatmap: heatmap.map(entry => {
            if (entry.date !== today || confirmedWaterMl === undefined) return entry;
            const water = confirmedWaterMl > 0;
            return { ...entry, water, score: Number(entry.workouts) + Number(entry.nutrition) + Number(water) };
        }),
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
