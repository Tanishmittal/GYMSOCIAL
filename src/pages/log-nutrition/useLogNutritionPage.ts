import { useDailyWater } from '@/hooks/use-daily-water';
import { useLocalDay } from '@/hooks/use-local-day';
import { NUTRITION_DEFAULTS } from '@/constants/config';
import { useAuth } from '@/services/auth-context';
import { MealLog, NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { FitnessCalculator } from '@/utils/fitness-calculator.util';
import { Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

export function useLogNutritionPage() {
    const router = useRouter();
    const { user } = useAuth();

    const [meals, setMeals] = useState<MealLog[]>([]);
    const [loading, setLoading] = useState(true);

    const currentDay = useLocalDay();
    const { date } = useLocalSearchParams<{ date?: string }>();
    const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= currentDay &&
        Number.isFinite(Date.parse(date + 'T00:00:00')) ? date : currentDay;
    const historical = day !== currentDay;
    const { waterMl, adjustWater } = useDailyWater(user?.id, day);

    const [targetCals, setTargetCals] = useState(NUTRITION_DEFAULTS.targetCalories);
    const [macroTargets, setMacroTargets] = useState({
        protein: NUTRITION_DEFAULTS.targetProtein,
        carbs: NUTRITION_DEFAULTS.targetCarbs,
        fats: NUTRITION_DEFAULTS.targetFats,
    });

    useEffect(() => {
        if (!user) return;

        let active = true;
        const loadNutrition = async () => {
            setLoading(true);
            const [logsRes, profileRes] = await Promise.all([
                NutritionService.getDailyLogs(user.id, day),
                ProfileService.getMyFitnessProfile(user.id)
            ]);

            if (!active) return;
            setMeals(logsRes.data ?? []);
            if (logsRes.error) Alert.alert('Could not load meals', 'Please try again.');
            if (profileRes.data) {
                const p = profileRes.data;
                if (p.weight && p.height && p.age) {
                    const bmr = FitnessCalculator.calculateBMR(p.weight, p.height, p.age, p.gender || 'male');
                    const tdee = FitnessCalculator.calculateTDEE(bmr, p.activityLevel || 'moderate');
                    const suggestions = FitnessCalculator.suggestMacros(tdee, p.fitnessGoal || 'maintenance', p.weight);
                    setTargetCals(suggestions.calories);
                    setMacroTargets({
                        protein: suggestions.protein,
                        carbs: suggestions.carbs,
                        fats: suggestions.fats
                    });
                }
            }
            setLoading(false);
        };

        void loadNutrition();
        return () => { active = false; };
    }, [user, day]);

    const handleDeleteMeal = async (mealId: string) => {
        if (historical) return;
        try {
            const { error } = await NutritionService.deleteMeal(mealId);
            if (error) throw error;
            setMeals(prev => prev.filter(m => m.id !== mealId));
        } catch {
            Alert.alert('Could not delete meal', 'Please try again.');
        }
    };

    const stats = useMemo(() => {
        return meals.reduce((acc, log) => ({
            calories: acc.calories + log.calories,
            protein: acc.protein + log.protein,
            carbs: acc.carbs + log.carbs,
            fats: acc.fats + log.fats
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
    }, [meals]);

    const remainingCals = targetCals - stats.calories;

    return {
        day, historical,
        waterMl,
        adjustWater,
        meals,
        loading,
        stats,
        targetCals,
        macroTargets,
        remainingCals,
        handleDeleteMeal,
        handleDone: () => router.back(),
        handleCancel: () => router.back(),
        refreshMeals: async () => {
            if (!user) return;
            const { data } = await NutritionService.getDailyLogs(user.id, day);
            if (data) setMeals(data);
        },
    };
}
