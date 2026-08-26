import { supabase } from '@/services/client';
import { FitnessService } from '@/services/fitness.service';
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
    const [duration, setDuration] = useState('45');
    const [calories, setCalories] = useState('300');
    const [notes, setNotes] = useState('');
    const [exercises, setExercises] = useState<ExerciseSummary[]>([INITIAL_EXERCISE]);
    const [loading, setLoading] = useState(false);

    const handleAddExercise = () => {
        setExercises(prev => [
            ...prev,
            { id: Date.now().toString(), name: '', sets: '', reps: '', weight: '', unit: 'lbs' }
        ]);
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
        if (loading) return;
        setLoading(true);

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                Alert.alert('Error', 'User not authenticated');
                return;
            }

            const validExercises = exercises.filter(e => e.name.trim().length > 0);
            if (validExercises.length === 0) {
                Alert.alert('No Exercises', 'Please add at least one exercise.');
                return;
            }

            const workoutTitle = title.trim() || 'Workout Session';
            const durationMins = parseInt(duration) || 45;
            const caloriesBurned = parseFloat(calories) || 0;

            // 1. Start session via FitnessService
            const { session, error: sessionError } = await FitnessService.startSession(
                user.id,
                workoutTitle,
                undefined,
                caloriesBurned,
                'Strength'
            );

            if (sessionError || !session?.id) throw sessionError || new Error('Failed to create session');

            // 2. Insert exercises & sets via FitnessService
            for (const ex of validExercises) {
                const { log, error: exLogError } = await FitnessService.logExercise(
                    session.id,
                    ex.name.trim()
                );

                if (exLogError || !log?.id) {
                    console.error('Failed to log exercise:', exLogError);
                    continue;
                }

                const numSets = parseInt(ex.sets) || 3;
                const repsCount = parseInt(ex.reps) || 10;
                let weightVal = parseFloat(ex.weight) || 0;
                if (ex.unit === 'lbs') {
                    weightVal = Math.round(weightVal * 0.453592 * 10) / 10;
                }

                const setsToInsert = [];
                for (let s = 1; s <= numSets; s++) {
                    setsToInsert.push({
                        weight: weightVal,
                        reps: repsCount,
                    });
                }

                if (setsToInsert.length > 0) {
                    await FitnessService.saveSets(log.id, setsToInsert);
                }
            }

            await FitnessService.finishSession(session.id, `${durationMins} mins`);

            // 3. Update calories in daily_metrics if provided
            if (caloriesBurned > 0) {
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
                    calories_burned: (existingMetric?.calories_burned || 0) + caloriesBurned
                }, { onConflict: 'user_id,log_date' });
            }

            Alert.alert("Success", "Workout logged successfully!", [
                { text: "OK", onPress: () => router.back() }
            ]);
        } catch (err: any) {
            console.error('Save workout error:', err);
            Alert.alert("Error", err.message || "Failed to save workout");
        } finally {
            setLoading(false);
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
        loading,
        isSaving: loading,
        handleAddExercise,
        updateExercise,
        removeExercise,
        handleSave,
        handleCancel: () => router.back(),
    };
}
