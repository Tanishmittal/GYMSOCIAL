import { localDayBounds } from '@/utils/date';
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

export interface AnalyzeMealRequest {
    description?: string;
    imageBase64?: string;
    mimeType?: string;
}

export interface AnalyzedMeal {
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
    items?: string[];
    note?: string;
}

const pendingWater = new Map<string, Promise<void>>();

// Serialize taps locally and retry if another client changes the same day's total.
async function adjustWater(userId: string, date: string, amountMl: number) {
    for (let attempt = 0; attempt < 4; attempt++) {
        const { data: row, error } = await supabase.from('daily_metrics')
            .select('id, water_intake').eq('user_id', userId).eq('log_date', date).maybeSingle();
        if (error) return { data: null, error };

        const water_intake = Math.max(0, (row?.water_intake ?? 0) + amountMl);
        if (!row) {
            const inserted = await supabase.from('daily_metrics')
                .insert({ user_id: userId, log_date: date, water_intake }).select('water_intake').single();
            if (inserted.error?.code === '23505') continue;
            return inserted;
        }

        const update = supabase.from('daily_metrics').update({ water_intake }).eq('id', row.id).eq('user_id', userId);
        const matched = row.water_intake === null
            ? update.is('water_intake', null)
            : update.eq('water_intake', row.water_intake);
        const result = await matched.select('water_intake').maybeSingle();
        if (result.error || result.data) return result;
    }
    return { data: null, error: new Error('Water intake changed. Please try again.') };
}

export const NutritionService = {
    async getDailyLogs(userId: string, date?: string) {
        let query = supabase
            .from('nutrition_logs')
            .select('*')
            .eq('user_id', userId)
            .order('logged_at', { ascending: false });

        if (date && date !== 'all' && date.trim() !== '') {
            const { start, end } = localDayBounds(date);
            query = query.gte('logged_at', start).lt('logged_at', end);
        } else {
            query = query.limit(50);
        }

        const { data, error } = await query;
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

    async getDailyMetrics(userId: string, date?: string) {
        if (!date || date === 'all' || date.trim() === '') {
            const { data, error } = await supabase
                .from('daily_metrics')
                .select('*')
                .eq('user_id', userId)
                .order('log_date', { ascending: false })
                .limit(30);

            return { data: data || [], error };
        }

        await pendingWater.get(userId + '/' + date);
        const { data, error } = await supabase
            .from('daily_metrics')
            .select('*')
            .eq('user_id', userId)
            .eq('log_date', date)
            .maybeSingle();

        return { data: data || { water_intake: 0, steps: 0, calories_burned: 0 }, error };
    },

    async getMetricsRange(userId: string, startDateIso: string, throughDay: string) {
        await pendingWater.get(userId + '/' + throughDay);
        const { data, error } = await supabase
            .from('daily_metrics')
            .select('*')
            .eq('user_id', userId)
            .gte('log_date', startDateIso)
            .lte('log_date', throughDay);

        return { data, error };
    },

    async getNutritionLogsRange(userId: string, startDateIso: string, endDateIso: string) {
        const { data, error } = await supabase
            .from('nutrition_logs')
            .select('*')
            .eq('user_id', userId)
            .gte('logged_at', startDateIso)
            .lt('logged_at', endDateIso);

        return { data: data as MealLog[] | null, error };
    },

    updateWaterIntake(userId: string, date: string, amountMl: number) {
        const key = userId + '/' + date;
        const previous = pendingWater.get(key) ?? Promise.resolve();
        const result = previous.then(() => adjustWater(userId, date, amountMl));
        const done = result.then(() => {}, () => {});
        pendingWater.set(key, done);
        void done.then(() => {
            if (pendingWater.get(key) === done) pendingWater.delete(key);
        });
        return result;
    },

    async deleteMeal(logId: string) {
        const { data, error } = await supabase
            .from('nutrition_logs')
            .delete()
            .eq('id', logId)
            .select('id').single();

        return { data, error };
    },

    async getRecentMeals(userId: string, limit = 8) {
        const { data, error } = await this.getDailyLogs(userId);
        if (error || !data) return { data: [] as MealLog[], error };

        const seen = new Set<string>();
        const unique: MealLog[] = [];
        for (const meal of data) {
            const key = meal.name?.trim().toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            unique.push(meal);
            if (unique.length >= limit) break;
        }
        return { data: unique, error: null };
    },

    async analyzeMeal(payload: AnalyzeMealRequest): Promise<{ data: AnalyzedMeal | null; error: string | null }> {
        try {
            const { data, error } = await supabase.functions.invoke<AnalyzedMeal & { error?: string }>('analyze-meal', {
                body: payload,
            });

            if (error) {
                let message = 'AI meal estimate is unavailable right now. You can enter values manually.';
                const context = (error as { context?: Response }).context;
                if (context && typeof context.json === 'function') {
                    try {
                        const body = await context.json() as { error?: string };
                        if (typeof body?.error === 'string' && body.error.trim()) {
                            message = body.error.trim();
                        }
                    } catch {
                        // Fall back to default message
                    }
                }
                return { data: null, error: message };
            }

            if (!data || typeof data.name !== 'string') {
                return { data: null, error: 'Could not estimate this meal. Try a clearer description or photo.' };
            }
            if (data.error) {
                return { data: null, error: data.error };
            }

            return {
                data: {
                    name: data.name,
                    calories: Math.max(0, Math.round(Number(data.calories) || 0)),
                    protein: Math.max(0, Number(data.protein) || 0),
                    carbs: Math.max(0, Number(data.carbs) || 0),
                    fats: Math.max(0, Number(data.fats) || 0),
                    items: Array.isArray(data.items) ? data.items : [],
                    note: data.note,
                },
                error: null,
            };
        } catch {
            return { data: null, error: 'Could not reach AI meal estimator. Check your connection or enter manually.' };
        }
    },
};
