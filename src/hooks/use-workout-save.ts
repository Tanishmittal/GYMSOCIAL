import { Alert } from 'react-native';
import { localDateKey } from '@/utils/date';
import { supabase } from '@/services/client';
import { FitnessService } from '@/services/fitness.service';
import { useRef } from 'react';

export const durationOnlyTypes = ['Cardio', 'HIIT', 'Mobility', 'Timed', 'Other'];

interface Workout {
    title: string;
    minutes: number;
    durationMode?: 'manual';
    notes?: string;
    calories?: number;
    type?: string;
    metricsDay?: string;
    exercises: { name: string; exerciseId?: string; sets: { weight: number; reps: number }[] }[];
}

type SetInput = { reps: string; weight: string };

export function repeatedSets(ex: SetInput & { sets: string; extra?: SetInput[] }, unit: string) {
    const count = Number(ex.sets);
    const extra = ex.extra ?? [];
    if (!Number.isInteger(count) || count < 1 || count + extra.length > 1000) throw new Error('Check the number of sets.');
    const parse = (set: SetInput) => {
        const reps = Number(set.reps);
        const weight = Number(set.weight);
        if (!Number.isInteger(reps) || reps < 1 || !set.weight.trim() || !Number.isFinite(weight) || weight < 0) {
            throw new Error('Check reps and weight for each set. Use 0 for bodyweight.');
        }
        return { reps, weight: unit === 'lbs' ? Number((weight * 0.45359237).toFixed(8)) : weight };
    };
    return [...Array.from({ length: count }, () => parse(ex)), ...extra.map(parse)];
}

export function useWorkoutSave() {
    const pending = useRef(false);
    const retry = useRef<{ signature: string; key: string } | null>(null);
    return async (userId: string, workout: Workout) => {
        if (pending.current) return false;
        const timed = durationOnlyTypes.includes(workout.type ?? '');
        if ((!timed && !workout.exercises.length) || workout.exercises.some(ex => !ex.sets.length ||
            ex.sets.some(s => !Number.isFinite(s.weight) || s.weight < 0 || !Number.isInteger(s.reps) || s.reps < 1))) {
            throw new Error('Check the weight and reps for each completed set.');
        }
        pending.current = true;
        try {
            // The player timer keeps ticking while the user retries.
            const signature = JSON.stringify([userId, { ...workout, minutes: undefined }]);
            if (retry.current?.signature !== signature) {
                retry.current = { signature, key: Date.now() + '-' + Math.random().toString(36).slice(2) };
            }
            const { data, error } = await supabase.rpc('save_workout', {
                p_user: userId, p_key: retry.current.key, p_workout: { ...workout, metricsDay: workout.metricsDay ?? localDateKey() },
            });
            if (error || !data) throw new Error('Could not confirm your workout. Please retry before closing.');
            retry.current = null;
            if (!workout.exercises.length) return true;
            const byId = new Map<string, number>();
            const goals = new Map<string, number>();
            for (const ex of workout.exercises) {
                const name = ex.name.trim().toLowerCase();
                const weight = Math.max(...ex.sets.map(set => set.weight));
                goals.set(name, Math.max(goals.get(name) ?? 0, weight));
                if (ex.exerciseId) byId.set(ex.exerciseId, Math.max(byId.get(ex.exerciseId) ?? 0, weight));
            }
            try {
                const { error: syncError } = await FitnessService.syncStrengthGoals(userId, goals, byId);
                if (syncError) throw syncError;
            } catch {
                Alert.alert('Workout saved', 'Some strength goals could not sync. Check your progress before updating them manually.');
            }
            return true;
        } finally {
            pending.current = false;
        }
    };
}
