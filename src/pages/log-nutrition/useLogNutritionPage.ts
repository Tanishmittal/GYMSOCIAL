import { NUTRITION_DEFAULTS } from '@/constants/config';
import { useAuth } from '@/services/auth-context';
import { MealLog, NutritionService } from '@/services/nutrition.service';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

export function useLogNutritionPage() {
    const router = useRouter();
    const { user } = useAuth();

    const [waterGlasses, setWaterGlassesState] = useState(4);
    const [meals, setMeals] = useState<MealLog[]>([]);
    const [loading, setLoading] = useState(true);

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (!user) return;

        const loadNutrition = async () => {
            setLoading(true);
            const [logsRes, metricsRes] = await Promise.all([
                NutritionService.getDailyLogs(user.id, today),
                NutritionService.getDailyMetrics(user.id, today)
            ]);

            if (logsRes.data) setMeals(logsRes.data);
            if (metricsRes.data && metricsRes.data.water_intake !== undefined) {
                const glasses = Math.round(metricsRes.data.water_intake / 250);
                setWaterGlassesState(glasses);
            }
            setLoading(false);
        };

        loadNutrition();
    }, [user, today]);

    const setWaterGlasses = (newGlasses: number) => {
        const val = Math.max(0, newGlasses);
        setWaterGlassesState(val);
        if (user) {
            NutritionService.setWaterIntake(user.id, today, val * 250);
        }
    };

    const handleDeleteMeal = async (mealId: string) => {
        setMeals(prev => prev.filter(m => m.id !== mealId));
        await NutritionService.deleteMeal(mealId);
    };

    const stats = useMemo(() => {
        return meals.reduce((acc, log) => ({
            calories: acc.calories + log.calories,
            protein: acc.protein + log.protein,
            carbs: acc.carbs + log.carbs,
            fats: acc.fats + log.fats
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
    }, [meals]);

    const targetCals = NUTRITION_DEFAULTS.targetCalories;
    const remainingCals = targetCals - stats.calories;

    return {
        waterGlasses,
        setWaterGlasses,
        meals,
        loading,
        stats,
        targetCals,
        remainingCals,
        handleDeleteMeal,
        handleDone: () => router.back(),
        handleCancel: () => router.back(),
        refreshMeals: async () => {
            if (!user) return;
            const { data } = await NutritionService.getDailyLogs(user.id, today);
            if (data) setMeals(data);
        },
    };
}
