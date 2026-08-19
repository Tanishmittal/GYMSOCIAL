import { supabase } from '@/services/client';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export interface ExerciseSummary {
    id: string;
    name: string;
    sets: string;
    reps: string;
    weight: string;
    unit: 'lbs' | 'kg';
}

const INITIAL_EXERCISE: ExerciseSummary = {
    id: '1',
    name: '',
    sets: '',
    reps: '',
    weight: '',
    unit: 'lbs'
};

export function useLogWorkoutPage() {
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [type, setType] = useState('Strength Training');
    const [duration, setDuration] = useState('');
    const [calories, setCalories] = useState('');
    const [notes, setNotes] = useState('');
    const [exercises, setExercises] = useState<ExerciseSummary[]>([INITIAL_EXERCISE]);
    const [isSaving, setIsSaving] = useState(false);

    const handleAddExercise = () => {
        setExercises([...exercises, {
            ...INITIAL_EXERCISE,
            id: Date.now().toString(),
            unit: 'lbs'
        }]);
    };

    const updateExercise = (id: string, field: keyof ExerciseSummary, value: string) => {
        setExercises(prev => prev.map(ex => ex.id === id ? { ...ex, [field]: value } : ex));
    };

    const removeExercise = (id: string) => {
        if (exercises.length > 1) {
            setExercises(prev => prev.filter(ex => ex.id !== id));
        }
    };

    const handleSave = async () => {
        if (isSaving) return;
        try {
            setIsSaving(true);
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert("Authentication Required", "Please log in to save your workout.");
                return;
            }

            const validExercises = exercises.filter(e => e.name.trim().length > 0);
            if (validExercises.length === 0 && !title.trim()) {
                Alert.alert("Incomplete Workout", "Please add at least a title or one exercise.");
                return;
            }

            const workoutTitle = title.trim() || type || 'Workout';
            const durationMins = parseInt(duration) || 45;

            // 1. Insert workout_sessions
            const { data: session, error: sessionError } = await supabase
                .from('workout_sessions')
                .insert({
                    user_id: user.id,
                    title: workoutTitle,
                    started_at: new Date(Date.now() - durationMins * 60 * 1000).toISOString(),
                    ended_at: new Date().toISOString()
                })
                .select()
                .single();

            if (sessionError) throw sessionError;

            // 2. Insert exercise logs and sets
            for (const ex of validExercises) {
                const { data: exLog, error: exLogError } = await supabase
                    .from('exercise_logs')
                    .insert({
                        session_id: session.id,
                        exercise_name: ex.name.trim()
                    })
                    .select()
                    .single();

                if (exLogError) {
                    console.error('Failed to log exercise:', exLogError);
                    continue;
                }

                const numSets = parseInt(ex.sets) || 3;
                const repsCount = parseInt(ex.reps) || 10;
                const weightKg = ex.unit === 'lbs'
                    ? (parseFloat(ex.weight) || 0) * 0.453592
                    : (parseFloat(ex.weight) || 0);

                const setsToInsert = [];
                for (let s = 1; s <= numSets; s++) {
                    setsToInsert.push({
                        exercise_log_id: exLog.id,
                        set_number: s,
                        reps: repsCount,
                        weight_kg: weightKg,
                        is_pr: false
                    });
                }

                if (setsToInsert.length > 0) {
                    await supabase.from('sets').insert(setsToInsert);
                }
            }

            // 3. Update calories in daily_metrics if provided
            const burned = parseFloat(calories);
            if (!isNaN(burned) && burned > 0) {
                const today = new Date().toISOString().split('T')[0];
                const { data: existingMetric } = await supabase
                    .from('daily_metrics')
                    .select('*')
                    .eq('user_id', user.id)
                    .eq('log_date', today)
                    .maybeSingle();

                await supabase.from('daily_metrics').upsert({
                    user_id: user.id,
                    log_date: today,
                    calories_burned: (existingMetric?.calories_burned || 0) + burned
                }, { onConflict: 'user_id,log_date' });
            }

            Alert.alert("Success", "Workout logged successfully!", [
                { text: "OK", onPress: () => router.back() }
            ]);
        } catch (err: any) {
            console.error('Save workout error:', err);
            Alert.alert("Error", err.message || "Failed to save workout");
        } finally {
            setIsSaving(false);
        }
    };

    return {
        title,
        setTitle,
        type,
        setType,
        duration,
        setDuration,
        calories,
        setCalories,
        notes,
        setNotes,
        exercises,
        isSaving,
        handleAddExercise,
        updateExercise,
        removeExercise,
        handleSave,
        handleCancel: () => router.back(),
    };
}
