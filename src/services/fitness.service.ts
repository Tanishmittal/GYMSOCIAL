import { aggregateCount } from '@/utils/aggregate-count';
import { localDateKey } from '@/utils/date';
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

    async getHistory(userId: string, limit = 10, sessionId?: string) {
        const query = supabase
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
        if (sessionId) query.eq('id', sessionId);
        return await query;
    },

    async getActivityWorkouts(userId: string, start: string, end: string) {
        // Use the same effective date as the activity feed, including legacy sessions.
        return await supabase.from('workout_sessions')
            .select('id,title,started_at,ended_at,created_at,duration,calories_burned,exercises:exercise_logs(sets(weight,reps))')
            .eq('user_id', userId)
            .or([
                'and(ended_at.gte.' + start + ',ended_at.lt.' + end + ')',
                'and(ended_at.is.null,started_at.gte.' + start + ',started_at.lt.' + end + ')',
                'and(ended_at.is.null,started_at.is.null,created_at.gte.' + start + ',created_at.lt.' + end + ')',
            ].join(','));
    },

    async getBodyWeightHistory(userId: string, range?: { from: string; until: string }) {
        const query = supabase
            .from('body_weight_logs')
            .select('*')
            .eq('user_id', userId)
            .order('logged_at', { ascending: true });
        if (range) query.gte('logged_at', range.from).lt('logged_at', range.until);
        const { data, error } = await query;
        return { data, error };
    },

    async getWorkoutStats() {
        const { data, error } = await supabase.rpc('my_workout_stats');
        if (error || !data) throw new Error('Workout totals unavailable');
        return data as { workouts: number; volume: number; hours: number };
    },

    async updateGoalProgress(goalId: string, newValue: number, onlyIncrease = false) {
        if (!Number.isFinite(newValue) || newValue < 0) {
            return { error: new Error('Progress value must be a valid non-negative number') };
        }

        // Compare the original history on write so simultaneous updates cannot erase entries.
        for (let attempt = 0; attempt < 3; attempt++) {
            const { data: goal, error: readError } = await supabase.from('user_goals')
                .select('*').eq('id', goalId).single();
            if (readError || !goal) return { error: readError || new Error('Goal not found') };
            const decreasing = Number(goal.target_value) < Number(goal.start_value);
            if (onlyIncrease && (decreasing || goal.is_completed || newValue <= Number(goal.current_value))) {
                return { data: goal, error: null };
            }
            const history = [...(goal.history ?? []), { date: new Date().toISOString(), value: newValue }];
            const query = supabase.from('user_goals').update({
                current_value: newValue, history,
                is_completed: decreasing ? newValue <= goal.target_value : newValue >= goal.target_value,
            }).eq('id', goalId);
            // History is append-only. The next slot must still be empty at commit time.
            query.is('history->' + (history.length - 1), null);
            const { data, error } = await query.select().maybeSingle();
            if (error || data) return { data, error };
        }
        return { error: new Error('Goal changed during save. Refresh and retry.') };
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
        return this.syncStrengthGoals(userId, new Map([[exerciseName.trim().toLowerCase(), value]]));
    },

    async syncStrengthGoals(userId: string, best: Map<string, number>, byId = new Map<string, number>()) {
        if (![...best.values(), ...byId.values()].some(value => value > 0)) return { error: null };
        const { data, error } = await supabase.from('user_goals').select('id,exercise_id,exercise_name,unit,current_value')
            .eq('user_id', userId).eq('goal_type', 'strength').eq('is_completed', false);
        if (error) return { error };
        let failure = null;
        for (const goal of data ?? []) {
            const value = (goal.exercise_id && byId.get(goal.exercise_id)) ?? best.get(goal.exercise_name?.trim().toLowerCase());
            const unit = (goal.unit || 'kg').toLowerCase().trim();
            if (!value || !['lb', 'lbs', 'kg'].includes(unit)) continue;
            const next = unit === 'kg' ? value : Math.round(value * 22.0462262) / 10;
            if (next > goal.current_value) {
                const result = await this.updateGoalProgress(goal.id, next, true);
                if (result.error) failure = result.error;
            }
        }
        return { error: failure };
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
                gymName: c.gym_name,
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

    async createChallenge(title: string, description: string, days: number, gymId: string | null) {
        return supabase.rpc('publish_arena_challenge', {
            p_title: title, p_description: description, p_days: days, p_gym: gymId,
        });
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
            const participantCount = aggregateCount(c.participants);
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

        const participantCount = aggregateCount(data.participants);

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

    async getActivityHeatmap(today = localDateKey()) {
        return supabase.rpc('my_tracking_days', {
            p_today: today, p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
    },
};
