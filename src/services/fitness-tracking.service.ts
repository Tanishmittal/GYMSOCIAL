import { supabase } from './client';

export interface Exercise {
    id: string;
    name: string;
    description?: string;
    category: string;
    equipment?: string;
    media_url?: string;
    muscles_worked?: string[];
    target_muscle?: string;
}

export interface RoutineExercise {
    id: string;
    routine_id: string;
    exercise_id: string;
    order_index: number;
    target_sets: number;
    target_reps: string;
    weight_kg?: number;
    rest_seconds: number;
    notes?: string;
    exercise?: Exercise;
}

export interface Routine {
    id: string;
    creator_id: string;
    name: string;
    description?: string;
    difficulty_level?: string;
    estimated_duration_mins?: number;
    is_public: boolean;
    exercises?: RoutineExercise[];
}

export const FitnessTrackingService = {
    /**
     * Fetch the complete exercise library
     */
    async getExercises(category?: string) {
        let query = supabase.from('exercises').select('*');
        if (category) {
            query = query.eq('category', category);
        }
        return await query.order('name', { ascending: true });
    },

    /**
     * Create a new custom routine
     */
    async createRoutine(userId: string, name: string, description?: string) {
        return await supabase
            .from('routines')
            .insert({
                creator_id: userId,
                name,
                description,
                is_public: false
            })
            .select()
            .single();
    },

    /**
     * Add an exercise to a routine
     */
    async addExerciseToRoutine(routineId: string, exerciseId: string, data: Partial<RoutineExercise>) {
        return await supabase
            .from('routine_exercises')
            .insert({
                routine_id: routineId,
                exercise_id: exerciseId,
                ...data
            })
            .select()
            .single();
    },

    /**
     * Fetch a full routine with its exercises
     */
    async getRoutineDetails(routineId: string) {
        return await supabase
            .from('routines')
            .select(`
                *,
                exercises:routine_exercises(
                    *,
                    exercise:exercises(*)
                )
            `)
            .eq('id', routineId)
            .single();
    },

    /**
     * Update an exercise in a routine
     */
    async updateRoutineExercise(id: string, updates: Partial<RoutineExercise>) {
        return await supabase
            .from('routine_exercises')
            .update(updates)
            .eq('id', id)
            .select()
            .single();
    },

    /**
     * Remove an exercise from a routine
     */
    async removeExerciseFromRoutine(id: string) {
        return await supabase
            .from('routine_exercises')
            .delete()
            .eq('id', id);
    },

    /**
     * Log a workout session based on a routine
     */
    async logSessionFromRoutine(userId: string, routineId: string) {
        // 1. Create the session
        const { data: session, error: sError } = await supabase
            .from('workout_sessions')
            .insert({
                user_id: userId,
                title: 'Workout Session',
                started_at: new Date().toISOString()
            })
            .select()
            .single();

        if (sError) return { error: sError };

        // 2. Fetch routine exercises to pre-fill logs
        const { data: rDetails } = await this.getRoutineDetails(routineId);
        if (rDetails && rDetails.exercises) {
            for (const re of rDetails.exercises) {
                // Insert logs for each exercise (high-level log)
                await supabase.from('exercise_logs').insert({
                    session_id: session.id,
                    exercise_id: re.exercise_id,
                    exercise_name: re.exercise?.name
                });
            }
        }

        return { session, error: null };
    }
};
