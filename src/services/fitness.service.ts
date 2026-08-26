import { WorkoutSession } from '@/types';
import { supabase } from './client';

export interface SetData {
    weight: number;
    reps: number;
    rpe?: number;
    isPR?: boolean;
}

export const FitnessService = {
    async startSession(
        userId: string, 
        title: string = 'Workout', 
        notes?: string, 
        caloriesBurned?: number, 
        workoutType: string = 'Strength'
    ) {
        const { data, error } = await supabase
            .from('workout_sessions')
            .insert({
                user_id: userId,
                title,
                notes: notes?.trim() || null,
                calories_burned: caloriesBurned || 0,
                workout_type: workoutType,
                started_at: new Date().toISOString()
            })
            .select()
            .single();

        return { session: data, error };
    },

    async logExercise(sessionId: string, exerciseName: string, exerciseId?: string) {
        const { data, error } = await supabase
            .from('exercise_logs')
            .insert({
                session_id: sessionId,
                exercise_id: exerciseId,
                exercise_name: exerciseName
            })
            .select()
            .single();

        return { log: data, error };
    },

    async saveSet(logId: string, setData: SetData) {
        const { data, error } = await supabase
            .from('sets')
            .insert({
                log_id: logId,
                weight: setData.weight,
                reps: setData.reps,
                rpe: setData.rpe,
                is_pr: setData.isPR
            })
            .select()
            .single();

        if (!error && setData.isPR) {
            // Trigger goal sync for PRs
            const { data: logData } = await supabase
                .from('exercise_logs')
                .select('exercise_name, session:workout_sessions(user_id)')
                .eq('id', logId)
                .single();

            if (logData && logData.session) {
                const sessionObj: any = Array.isArray(logData.session) ? logData.session[0] : logData.session;
                const userId = sessionObj?.user_id;
                const exerciseName = logData.exercise_name;
                if (userId && exerciseName) {
                    this.syncGoalsWithLogs(userId, exerciseName, setData.weight);
                }
            }
        }

        return { set: data, error };
    },

    async getMaxWeightForExercise(userId: string, exerciseName: string): Promise<number> {
        try {
            const { data } = await supabase
                .from('exercise_logs')
                .select(`
                    id,
                    session:workout_sessions!inner(user_id),
                    sets(weight)
                `)
                .eq('session.user_id', userId)
                .ilike('exercise_name', exerciseName.trim());

            if (!data || data.length === 0) return 0;
            let maxWeight = 0;
            data.forEach((log: any) => {
                log.sets?.forEach((s: any) => {
                    if (s.weight && s.weight > maxWeight) maxWeight = s.weight;
                });
            });
            return maxWeight;
        } catch {
            return 0;
        }
    },

    async saveSets(logId: string, setsData: SetData[]) {
        if (!setsData.length) return { sets: [], error: null };

        let exerciseName = '';
        let userId = '';
        let maxWeightBefore = 0;

        try {
            const { data: logData } = await supabase
                .from('exercise_logs')
                .select('exercise_name, session:workout_sessions(user_id)')
                .eq('id', logId)
                .single();

            if (logData && logData.session) {
                const sessionObj: any = Array.isArray(logData.session) ? logData.session[0] : logData.session;
                userId = sessionObj?.user_id || '';
                exerciseName = logData.exercise_name || '';
                if (userId && exerciseName) {
                    maxWeightBefore = await this.getMaxWeightForExercise(userId, exerciseName);
                }
            }
        } catch (e) {
            console.warn('Error fetching prior max weight:', e);
        }

        let maxNewWeight = 0;
        setsData.forEach(s => {
            if (s.weight > maxNewWeight) maxNewWeight = s.weight;
        });

        const isNewPR = maxNewWeight > 0 && maxNewWeight > maxWeightBefore;

        const rows = setsData.map((s, idx) => ({
            log_id: logId,
            set_number: idx + 1,
            weight: s.weight,
            reps: s.reps,
            rpe: s.rpe,
            is_pr: s.isPR ?? (isNewPR && s.weight === maxNewWeight)
        }));

        const { data, error } = await supabase
            .from('sets')
            .insert(rows)
            .select();

        if (!error && isNewPR && userId && exerciseName) {
            this.syncGoalsWithLogs(userId, exerciseName, maxNewWeight);
        }

        return { sets: data, error };
    },

    async finishSession(sessionId: string, durationInterval?: string) {
        const { data, error } = await supabase
            .from('workout_sessions')
            .update({
                ended_at: new Date().toISOString(),
                duration: durationInterval // Postgres interval format '1 hour 30 mins' or ISO
            })
            .eq('id', sessionId)
            .select()
            .single();

        return { session: data, error };
    },

    async getHistory(userId: string, limit = 10) {
        const { data, error } = await supabase
            .from('workout_sessions')
            .select(`
                *,
                exercises:exercise_logs(
                    *,
                    sets(*)
                )
            `)
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(limit);

        return { data, error };
    },

    async addBodyWeightLog(userId: string, weightKg: number) {
        const { data, error } = await supabase
            .from('body_weight_logs')
            .insert({
                user_id: userId,
                weight_kg: weightKg,
                logged_at: new Date().toISOString()
            })
            .select()
            .single();

        if (!error) {
            await supabase
                .from('profiles')
                .update({ weight_kg: weightKg })
                .eq('id', userId);
        }

        return { data, error };
    },

    async getBodyWeightHistory(userId: string) {
        const { data, error } = await supabase
            .from('body_weight_logs')
            .select('*')
            .eq('user_id', userId)
            .order('logged_at', { ascending: true });

        return { data, error };
    },

    async getWorkoutStats(userId: string) {
        const { data, error } = await supabase
            .from('workout_sessions')
            .select(`
                id,
                duration,
                exercise_logs(
                    sets(weight, reps)
                )
            `)
            .eq('user_id', userId);

        if (error || !data) return { data: { workouts: 0, volume: 0, hours: 0 }, error };

        let totalVolume = 0;
        let totalWorkouts = data.length;
        let totalMinutes = 0;

        (data as any[]).forEach(session => {
            const logs = session.exercise_logs || session.exercises || [];
            logs.forEach((log: any) => {
                log.sets?.forEach((set: any) => {
                    totalVolume += (set.weight || 0) * (set.reps || 0);
                });
            });

            if (session.duration) {
                const durStr = String(session.duration);
                const match = durStr.match(/(\d+)\s*(hour|minute|min)/g);
                if (match) {
                    match.forEach(part => {
                        const [value, unit] = part.split(/\s+/);
                        const num = parseInt(value, 10);
                        if (unit.startsWith('hour')) totalMinutes += num * 60;
                        else totalMinutes += num;
                    });
                } else {
                    const parsedNum = parseInt(durStr, 10);
                    totalMinutes += !isNaN(parsedNum) && parsedNum > 0 ? parsedNum : 45;
                }
            } else {
                totalMinutes += 45;
            }
        });

        const hours = parseFloat((totalMinutes / 60).toFixed(1));

        return {
            data: {
                workouts: totalWorkouts,
                volume: Math.round(totalVolume),
                hours,
            },
            error: null
        };
    },

    async getHeatmapData(userId: string) {
        const { data, error } = await supabase
            .from('workout_sessions')
            .select('started_at')
            .eq('user_id', userId)
            .order('started_at', { ascending: true });

        if (error) return { error };

        // Aggregate by date
        const counts: Record<string, number> = {};
        data.forEach(s => {
            const date = s.started_at.split('T')[0];
            counts[date] = (counts[date] || 0) + 1;
        });

        return { data: counts, error: null };
    },

    async getMuscleFatigue(userId: string) {
        // Query last 7 days of training with muscle target info
        const { data, error } = await supabase
            .from('exercise_logs')
            .select(`
                exercise:exercises(target_muscle),
                session:workout_sessions!inner(started_at)
            `)
            .eq('session.user_id', userId)
            .gte('session.started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

        if (error) return { error };

        // Default recovery (100 = fresh)
        const recovery: Record<string, number> = {
            'Chest': 100,
            'Back': 100,
            'Legs': 100,
            'Arms': 100
        };

        const now = Date.now();
        // Training reduces recovery to 20%, and it takes 48 hours to reach 100%.

        (data as any[] || [])?.forEach((log: any) => {
            const muscle = log.exercise?.target_muscle;
            if (!muscle || !recovery[muscle]) return;

            const sessionTime = new Date(log.session.started_at).getTime();
            const hoursSince = (now - sessionTime) / (1000 * 60 * 60);

            // Simple recovery model: 
            // Training sets recovery to 20. 
            // It recovers linearly to 100 over 48 hours.
            const currentRecovery = Math.min(100, 20 + (hoursSince * (80 / 48)));

            // If multiple sessions, take the most fatigued one
            if (currentRecovery < recovery[muscle]) {
                recovery[muscle] = Math.round(currentRecovery);
            }
        });

        return {
            data: Object.entries(recovery).map(([label, value]) => ({ label, value })),
            error: null
        };
    },

    async updateGoalProgress(goalId: string, newValue: number) {
        if (typeof newValue !== 'number' || isNaN(newValue) || newValue < 0) {
            return { error: new Error('Progress value must be a valid non-negative number') };
        }

        // Fetch current goal to update history
        const { data: goal } = await supabase
            .from('user_goals')
            .select('*')
            .eq('id', goalId)
            .single();

        if (!goal) return { error: new Error('Goal not found') };

        const history = goal.history || [];
        history.push({ date: new Date().toISOString(), value: newValue });

        // Calculate direction-aware completion (e.g. weight loss target < start)
        const isDecreasingGoal = typeof goal.start_value === 'number' && goal.target_value < goal.start_value;
        const isCompleted = isDecreasingGoal 
            ? newValue <= goal.target_value 
            : newValue >= goal.target_value;

        const { data, error } = await supabase
            .from('user_goals')
            .update({
                current_value: newValue,
                history,
                is_completed: isCompleted
            })
            .eq('id', goalId)
            .select()
            .single();

        return { data, error };
    },

    async createGoal(userId: string, goal: any) {
        const goalPayload = {
            user_id: userId,
            title: goal.title || goal.goal_type || 'Fitness Goal',
            start_value: typeof goal.start_value === 'number' ? goal.start_value : 0,
            ...goal,
            current_value: typeof goal.current_value === 'number' ? goal.current_value : (goal.start_value || 0)
        };

        const { data, error } = await supabase
            .from('user_goals')
            .insert(goalPayload)
            .select()
            .single();

        return { data, error };
    },

    async deleteGoal(goalId: string) {
        if (!goalId) return { error: new Error('Invalid goal ID') };
        const { error } = await supabase
            .from('user_goals')
            .delete()
            .eq('id', goalId);

        return { error };
    },

    async syncGoalsWithLogs(userId: string, exerciseName: string, value: number) {
        if (!exerciseName || !exerciseName.trim()) return;

        // Find matching active strength goals for this exercise using case-insensitive ilike
        const { data: goals } = await supabase
            .from('user_goals')
            .select('*')
            .eq('user_id', userId)
            .eq('goal_type', 'strength')
            .ilike('exercise_name', exerciseName.trim())
            .eq('is_completed', false);

        if (!goals || goals.length === 0) return;

        // Update all matching goals if the new value is higher than current
        for (const goal of goals) {
            if (value > goal.current_value) {
                await this.updateGoalProgress(goal.id, value);
            }
        }
    },

    async getRoutines(userId: string) {
        const { data, error } = await supabase
            .from('routines')
            .select('*')
            .eq('creator_id', userId)
            .order('created_at', { ascending: false });

        return { data, error };
    },

    async getUserGoals(userId: string) {
        const { data, error } = await supabase
            .from('user_goals')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        return { data, error };
    },

    async getWeeklySchedule(userId: string) {
        let { data, error } = await supabase
            .from('user_schedules')
            .select('*')
            .eq('user_id', userId)
            .order('day_index', { ascending: true });

        // If no data, we could trigger a seed or return null to let the UI handle it
        return { data, error };
    },

    async seedSchedule(userId: string) {
        const { error } = await supabase.rpc('seed_user_schedule', { target_user_id: userId });
        return { error };
    },

    async getPopularWorkouts(limit = 10) {
        const { data, error } = await supabase
            .from('routines')
            .select('*')
            .eq('is_public', true)
            .limit(limit);

        if (error) return { data: [], error };

        const workouts: any[] = (data || []).map((workout: any) => ({
            id: workout.id,
            title: workout.name || 'Workout',
            imageUrl: workout.image_url || '',
            image: workout.image_url || '',
            duration: workout.estimated_duration || '45 min',
            difficulty: (workout.difficulty_level as 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro') || 'Intermediate',
            category: workout.category || 'Strength'
        }));

        return { data: workouts, error: null };
    },

    async getUserChallenges(userId: string) {
        try {
            const { data, error } = await supabase
                .from('user_challenges')
                .select('*')
                .eq('user_id', userId)
                .eq('completed', false);

            if (error) {
                console.warn('getUserChallenges query notice:', error.message);
                return { data: null, error };
            }

            const challenges = (data || []).map((c: any) => ({
                id: c.id,
                challenge_id: c.challenge_id,
                title: c.title,
                progress: c.progress || 0,
                total: c.total || 30,
                icon: c.icon || 'dumbbell.fill',
                color: c.color || '#7F56D9'
            }));

            return { data: challenges, error: null };
        } catch (err: any) {
            return { data: null, error: err };
        }
    },

    async getChallenges(limit = 20) {
        const { data, error } = await supabase
            .from('challenges')
            .select(`
                *,
                participants:user_challenges(count)
            `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) return { data: null, error };

        const challenges = (data || []).map((c: any) => {
            const participantCount = Array.isArray(c.participants) ? c.participants.length : (c.participants?.count ?? 0);
            return {
                id: c.id,
                title: c.title,
                description: c.description,
                icon: c.icon || 'dumbbell.fill',
                color: c.color || '#7F56D9',
                total: c.total_days || 30,
                participants: participantCount,
                start_date: c.start_date,
                end_date: c.end_date,
                rules: c.rules || [],
            };
        });

        return { data: challenges, error: null };
    },

    async getChallenge(id: string, userId?: string) {
        const { data, error } = await supabase
            .from('challenges')
            .select(`
                *,
                participants:user_challenges(count)
            `)
            .eq('id', id)
            .maybeSingle();

        if (error) return { data: null, error };
        if (!data) return { data: null, error: new Error('Challenge not found') };

        const participantCount = Array.isArray(data.participants) ? data.participants.length : (data.participants?.count ?? 0);

        let userChallenge: any = null;
        if (userId) {
            const { data: uc } = await supabase
                .from('user_challenges')
                .select('*')
                .eq('user_id', userId)
                .eq('challenge_id', id)
                .maybeSingle();
            userChallenge = uc;
        }

        return {
            data: {
                id: data.id,
                title: data.title,
                description: data.description,
                icon: data.icon || 'dumbbell.fill',
                color: data.color || '#7F56D9',
                total: data.total_days || 30,
                participants: participantCount,
                start_date: data.start_date,
                end_date: data.end_date,
                rules: data.rules || [],
                progress: userChallenge?.progress ?? 0,
                isJoined: !!userChallenge,
            },
            error: null,
        };
    },

    async joinChallenge(userId: string, challenge: { id: string; title: string; icon?: string; color?: string; total?: number }) {
        return await supabase
            .from('user_challenges')
            .insert({
                user_id: userId,
                challenge_id: challenge.id,
                title: challenge.title,
                icon: challenge.icon || 'dumbbell.fill',
                color: challenge.color || '#7F56D9',
                total: challenge.total || 30,
                progress: 0,
                completed: false,
            })
            .select()
            .single();
    },

    async leaveChallenge(userId: string, challengeId: string) {
        return await supabase
            .from('user_challenges')
            .delete()
            .eq('user_id', userId)
            .eq('challenge_id', challengeId);
    },

    async getActivityHeatmap(userId: string, days = 28) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days + 1);
        startDate.setHours(0, 0, 0, 0);
        const startIso = startDate.toISOString();

        try {
            const [workouts, nutrition, metrics] = await Promise.all([
                supabase.from('workout_sessions').select('started_at').eq('user_id', userId).gte('started_at', startIso),
                supabase.from('nutrition_logs').select('logged_at').eq('user_id', userId).gte('logged_at', startIso),
                supabase.from('daily_metrics').select('log_date, water_intake').eq('user_id', userId).gte('log_date', startIso.split('T')[0])
            ]);

            const heatmap: Record<string, { workouts: boolean; nutrition: boolean; water: boolean }> = {};

            // Initialize heatmap with empty days
            for (let i = 0; i < days; i++) {
                const date = new Date(startDate);
                date.setDate(date.getDate() + i);
                const dateKey = date.toISOString().split('T')[0];
                heatmap[dateKey] = { workouts: false, nutrition: false, water: false };
            }

            workouts.data?.forEach((w: any) => {
                if (w.started_at) {
                    const day = w.started_at.split('T')[0];
                    if (heatmap[day]) heatmap[day].workouts = true;
                }
            });

            nutrition.data?.forEach((n: any) => {
                if (n.logged_at) {
                    const day = n.logged_at.split('T')[0];
                    if (heatmap[day]) heatmap[day].nutrition = true;
                }
            });

            metrics.data?.forEach((m: any) => {
                const day = m.log_date;
                if (heatmap[day] && m.water_intake > 0) heatmap[day].water = true;
            });

            return {
                data: Object.entries(heatmap).map(([date, activity]) => ({
                    date,
                    ...activity,
                    score: (activity.workouts ? 1 : 0) + (activity.nutrition ? 1 : 0) + (activity.water ? 1 : 0)
                })).sort((a, b) => a.date.localeCompare(b.date)),
                error: null
            };
        } catch (err) {
            return { data: null, error: err };
        }
    }
};
