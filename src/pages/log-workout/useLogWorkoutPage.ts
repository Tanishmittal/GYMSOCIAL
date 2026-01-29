import { useRouter } from 'expo-router';
import { useState } from 'react';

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

    const handleSave = () => {
        // Save logic to be implemented with Supabase
        router.back();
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
        handleAddExercise,
        updateExercise,
        removeExercise,
        handleSave,
        handleCancel: () => router.back(),
    };
}
