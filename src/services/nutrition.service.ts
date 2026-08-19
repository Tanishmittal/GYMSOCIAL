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
        const startOfDay = `${date}T00:00:00.000Z`;
        const endOfDay = `${date}T23:59:59.999Z`;

        const { data, error } = await supabase
            .from('nutrition_logs')
            .select('*')
            .eq('user_id', userId)
            .gte('logged_at', startOfDay)
            .lte('logged_at', endOfDay)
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
            calories: acc.calories + (log.calories || 0),
            protein: acc.protein + (log.protein || 0),
            carbs: acc.carbs + (log.carbs || 0),
            fats: acc.fats + (log.fats || 0)
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });

        return { data: stats, error: null };
    },

    async getDailyMetrics(userId: string, date: string) {
        const { data, error } = await supabase
            .from('daily_metrics')
            .select('*')
            .eq('user_id', userId)
            .eq('log_date', date)
            .maybeSingle();

        return { data: data || { water_intake: 0, steps: 0, calories_burned: 0 }, error };
    },

    async updateWaterIntake(userId: string, date: string, amountMl: number) {
        const { data: existing } = await this.getDailyMetrics(userId, date);
        const newTotal = Math.max(0, (existing?.water_intake || 0) + amountMl);

        const { data, error } = await supabase
            .from('daily_metrics')
            .upsert({
                user_id: userId,
                log_date: date,
                water_intake: newTotal,
                steps: existing?.steps || 0,
                calories_burned: existing?.calories_burned || 0
            }, { onConflict: 'user_id,log_date' })
            .select()
            .maybeSingle();

        return { data, error };
    },

    async setWaterIntake(userId: string, date: string, totalMl: number) {
        const { data: existing } = await this.getDailyMetrics(userId, date);
        const { data, error } = await supabase
            .from('daily_metrics')
            .upsert({
                user_id: userId,
                log_date: date,
                water_intake: Math.max(0, totalMl),
                steps: existing?.steps || 0,
                calories_burned: existing?.calories_burned || 0
            }, { onConflict: 'user_id,log_date' })
            .select()
            .maybeSingle();

        return { data, error };
    },

    async deleteMeal(logId: string) {
        const { data, error } = await supabase
            .from('nutrition_logs')
            .delete()
            .eq('id', logId);

        return { data, error };
    }
};
