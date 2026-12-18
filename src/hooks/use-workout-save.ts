import { supabase } from '@/services/client';
import { FitnessService } from '@/services/fitness.service';
import { useRef } from 'react';

interface Workout {
    title: string;
    minutes: number;
    notes?: string;
    calories?: number;
    type?: string;
    metricsDay?: string;
    exercises: { name: string; exerciseId?: string; sets: { weight: number; reps: number }[] }[];
}

export function repeatedSets(ex: { sets: string; reps: string; weight: string }, unit: string) {
    const count = Number(ex.sets || 3);
    const reps = Number(ex.reps || 10);
    const weight = Number(ex.weight);
    if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error('Check the number of sets.');
    return Array.from({ length: count }, () => ({
        reps, weight: unit === 'lbs' ? Math.round(weight * 4.53592) / 10 : weight,
    }));
}

export function useWorkoutSave() {
    const pending = useRef(false);
    const retry = useRef<{ signature: string; key: string } | null>(null);
    return async (userId: string, workout: Workout) => {
        if (pending.current) return false;
        if (!workout.exercises.length || workout.exercises.some(ex => !ex.sets.length ||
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
                p_user: userId, p_key: retry.current.key, p_workout: workout,
            });
            if (error || !data) throw new Error('Could not confirm your workout. Please retry before closing.');
            retry.current = null;
            for (const ex of workout.exercises) {
                const best = Math.max(...ex.sets.map(set => set.weight));
                if (best > 0) void FitnessService.syncGoalsWithLogs(userId, ex.name, best).catch(console.warn);
            }
            return true;
        } finally {
            pending.current = false;
        }
    };
}
