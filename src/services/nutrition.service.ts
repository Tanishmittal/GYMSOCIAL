import { supabase } from './client';

export interface MealLog {
    id: string;
    user_id: string;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    meal_type: string;
    logged_at: string;
}

export const NutritionService = {
    async getDailyLogs(userId: string, date: string) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        const { data, error } = await supabase
            .from('nutrition_logs')
            .select('*')
            .eq('user_id', userId)
            .gte('logged_at', startOfDay.toISOString())
            .lte('logged_at', endOfDay.toISOString())
            .order('logged_at', { ascending: true });

        return { data: data as MealLog[] | null, error };
    },

    async addLog(log: Omit<MealLog, 'id' | 'logged_at'>) {
        const { data, error } = await supabase
            .from('nutrition_logs')
            .insert({
                ...log,
                logged_at: new Date().toISOString()
            })
            .select()
            .single();

        return { data, error };
    },

    async getDailyStats(userId: string, date: string) {
        const { data, error } = await this.getDailyLogs(userId, date);
        if (error || !data) return { data: null, error };

        const stats = data.reduce((acc, log) => ({
            calories: acc.calories + log.calories,
            protein: acc.protein + log.protein,
            carbs: acc.carbs + log.carbs,
            fats: acc.fats + log.fats
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });

        return { data: stats, error: null };
    }
};
