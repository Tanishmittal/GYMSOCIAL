import { localDateKey } from '@/utils/date';
import { supabase } from '@/services/client';
import { repeatedSets, useWorkoutSave } from '@/hooks/use-workout-save';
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
    const saveWorkout = useWorkoutSave();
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

            const saved = await saveWorkout(user.id, {
                title: workoutTitle, minutes: durationMins, calories: caloriesBurned,
                metricsDay: localDateKey(),
                exercises: validExercises.map(ex => ({
                    name: ex.name.trim(), sets: repeatedSets(ex, ex.unit),
                })),
            });
            if (!saved) return;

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
