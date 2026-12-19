import exerciseCatalog from '@/constants/exercise-catalog.json';
import { supabase } from './client';

export interface Exercise {
    id: string;
    external_id?: string;
    name: string;
    description?: string;
    category: string;
    body_part?: string;
    target_muscle?: string;
    equipment?: string;
    equipment_type?: string;
    media_url?: string;
    gif_url?: string;
    poster_url?: string;
    muscles_worked?: string[];
    secondary_muscles?: string[];
    instructions?: string[];
    common_mistakes?: string[];
    benefits?: string[];
    use_cases?: string[];
    duration_seconds?: number;
    images?: string[];
    level?: string;
}

export interface RoutineExercise {
    id?: string;
    routine_id?: string;
    exercise_id?: string;
    exercise_name?: string;
    order_index: number;
    target_sets: number;
    target_reps: string;
    target_weight_kg?: number;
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

export function normalizeExerciseCategory(category?: string, targetMuscle?: string, bodyPart?: string, musclesWorked?: string[]): string {
    const pm = [targetMuscle, bodyPart, ...(musclesWorked || [])].filter(Boolean).join(' ').toLowerCase();
    const cat = (category || '').toLowerCase();

    if (pm.includes('chest') || pm.includes('pectoral') || cat.includes('chest')) return 'Chest';
    if (pm.includes('back') || pm.includes('lat') || pm.includes('trap') || cat.includes('back')) return 'Back';
    if (pm.includes('quad') || pm.includes('glute') || pm.includes('hamstring') || pm.includes('calf') || pm.includes('calves') || pm.includes('leg') || pm.includes('adductor') || cat.includes('leg') || cat.includes('squat') || cat.includes('hinge') || cat.includes('lunge')) return 'Legs';
    if (pm.includes('shoulder') || pm.includes('deltoid') || pm.includes('delts') || cat.includes('shoulder')) return 'Shoulders';
    if (pm.includes('bicep') || pm.includes('tricep') || pm.includes('arm') || pm.includes('forearm') || cat.includes('arm')) return 'Arms';
    if (pm.includes('abs') || pm.includes('core') || pm.includes('oblique') || pm.includes('abdominal') || cat.includes('core')) return 'Core';
    if (cat.includes('cardio') || pm.includes('cardio')) return 'Cardio';
    if (cat.includes('mobility') || cat.includes('stretch') || pm.includes('stretch')) return 'Mobility';

    if (cat.includes('push')) return 'Chest';
    if (cat.includes('pull')) return 'Back';

    return category && category !== 'Full Body' ? category : 'Other';
}

function normalizeExercise(item: Exercise): Exercise {
    return {
        ...item,
        category: normalizeExerciseCategory(item.category, item.target_muscle, item.body_part, item.muscles_worked),
        equipment: item.equipment || item.equipment_type,
        media_url: item.media_url || item.gif_url,
        muscles_worked: item.muscles_worked || (item.target_muscle ? [item.target_muscle] : []),
    };
}

function localExercises(): Exercise[] {
    return (exerciseCatalog as any[]).map((ex) => ({
        id: ex.id,
        external_id: ex.externalId,
        name: ex.name,
        category: normalizeExerciseCategory(ex.category, ex.targetMuscle, ex.bodyPart, ex.musclesWorked),
        body_part: ex.bodyPart,
        target_muscle: ex.targetMuscle,
        equipment: ex.equipment,
        equipment_type: ex.equipmentType,
        media_url: ex.mediaUrl,
        gif_url: ex.gifUrl,
        muscles_worked: ex.musclesWorked,
        secondary_muscles: ex.secondaryMuscles,
        instructions: ex.instructions,
        images: ex.images,
        level: ex.level,
    }));
}

export const FitnessTrackingService = {
    async getExerciseByName(name: string): Promise<Exercise | undefined> {
        const key = name.trim().toLowerCase();
        if (!key) return undefined;
        try {
            const pattern = key.replace(/[\\%_]/g, '\\$&');
            const { data } = await supabase.from('exercises').select('*').ilike('name', pattern).limit(1);
            if (data?.[0]) return normalizeExercise(data[0]);
        } catch {
            // Offline or no exact database match: use the bundled catalog.
        }
        const local = localExercises();
        return local.find(item => item.name.toLowerCase() === key) ?? local.find(item => {
            const candidate = item.name.toLowerCase();
            return key.includes(candidate) || candidate.includes(key);
        });
    },


    /**
     * Fetch the complete exercise library with local fallback
     */
    async getExercises(category?: string): Promise<{ data: Exercise[]; error: any }> {
        try {
            let query = supabase.from('exercises').select('*');
            if (category && category !== 'All') {
                query = query.eq('category', category);
            }
            const { data, error } = await query.order('name', { ascending: true });

            if (data && data.length > 0) {
                return {
                    data: data.map(normalizeExercise),
                    error: null,
                };
            }

            if (error) {
                console.warn('Supabase exercises query error, using local catalog fallback:', error.message);
            }
        } catch (err) {
            console.warn('Network error fetching exercises, using local catalog fallback:', err);
        }

        // Fallback to rich embedded catalog
        let fallbackList = localExercises();

        if (category && category !== 'All') {
            fallbackList = fallbackList.filter((ex) => ex.category?.toLowerCase() === category.toLowerCase());
        }

        return { data: fallbackList, error: null };
    },

    /**
     * Get all custom routines created by a user
     */
    async getUserRoutines(userId: string) {
        return await supabase
            .from('routines')
            .select(`
                *,
                exercises:routine_exercises(
                    *,
                    exercise:exercises(*)
                )
            `)
            .eq('creator_id', userId)
            .order('created_at', { ascending: false });
    },

    /**
     * Create a new custom routine
     */
    async createRoutine(userId: string, name: string, description?: string, structure?: any) {
        return await supabase
            .from('routines')
            .insert({
                creator_id: userId,
                name,
                description,
                structure: structure || null,
                is_public: false,
            })
            .select()
            .single();
    },

    /**
     * Add multiple exercises to a routine in bulk
     */
    async addExercisesToRoutine(routineId: string, exercises: Partial<RoutineExercise>[]) {
        const rows = exercises
            .filter((item) => item.exercise_id)
            .map((item, index) => ({
                routine_id: routineId,
                exercise_id: item.exercise_id,
                exercise_name: item.exercise?.name || item.exercise_name,
                order_index: item.order_index !== undefined ? item.order_index : index,
                target_sets: item.target_sets || 3,
                target_reps: item.target_reps ? String(item.target_reps) : '10',
                target_weight_kg: item.target_weight_kg ?? item.weight_kg ?? 0,
                rest_seconds: item.rest_seconds || 60,
                notes: item.notes || null,
            }));

        if (rows.length === 0) return { data: [], error: null };

        return await supabase
            .from('routine_exercises')
            .insert(rows)
            .select();
    },

    /**
     * Add an exercise to a routine
     */
    async addExerciseToRoutine(routineId: string, exerciseId: string, data: Partial<RoutineExercise>) {
        const targetWeight = data.target_weight_kg ?? data.weight_kg;
        return await supabase
            .from('routine_exercises')
            .insert({
                routine_id: routineId,
                exercise_id: exerciseId,
                exercise_name: data.exercise?.name || data.exercise_name,
                order_index: data.order_index || 0,
                target_sets: data.target_sets || 3,
                target_reps: data.target_reps ? String(data.target_reps) : '10',
                target_weight_kg: targetWeight,
                rest_seconds: data.rest_seconds || 60,
                notes: data.notes,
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
        const payload: any = { ...updates };
        if (payload.weight_kg !== undefined && payload.target_weight_kg === undefined) {
            payload.target_weight_kg = payload.weight_kg;
            delete payload.weight_kg;
        }
        return await supabase
            .from('routine_exercises')
            .update(payload)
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
                started_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (sError) return { error: sError };

        // 2. Fetch routine exercises to pre-fill logs
        const { data: rDetails } = await this.getRoutineDetails(routineId);
        if (rDetails && rDetails.exercises) {
            for (const re of rDetails.exercises) {
                // Insert logs for each exercise
                await supabase.from('exercise_logs').insert({
                    session_id: session.id,
                    exercise_id: re.exercise_id,
                    exercise_name: re.exercise?.name || re.exercise_name,
                });
            }
        }

        return { session, error: null };
    },

    async savePrivatePlan(planId: string, name: string, structure: unknown, rows: unknown[]) {
        return await supabase.rpc('save_private_plan', {
            p_id: planId,
            p_name: name,
            p_structure: structure,
            p_rows: rows,
        });
    },
};

