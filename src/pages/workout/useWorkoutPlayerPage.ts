import { useAuth } from '@/services/auth-context';
import { supabase } from '@/services/client';
import { useWorkoutSave } from '@/hooks/use-workout-save';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

interface Set {
    id: string;
    weight: string;
    reps: string;
    isCompleted: boolean;
}

interface Exercise {
    id: string;
    name: string;
    restSeconds?: number;
    sets: Set[];
}

export function useWorkoutPlayerPage() {
    const saveWorkout = useWorkoutSave();
    const router = useRouter();
    const { id, title = 'Active Session' } = useLocalSearchParams();
    const { user } = useAuth();

    const [seconds, setSeconds] = useState(0);
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [isResting, setIsResting] = useState(false);
    const [restSeconds, setRestSeconds] = useState(60);

    // Load exercises from routine or database
    useEffect(() => {
        const fetchExercises = async () => {
            try {
                // If a routine id is provided, fetch routine exercises
                if (id && id !== '1') {
                    const { data: routineData } = await supabase
                        .from('routines')
                        .select(`
                            name,
                            routine_exercises(
                                *,
                                exercise:exercises(*)
                            )
                        `)
                        .eq('id', id)
                        .maybeSingle();

                    if (routineData?.routine_exercises && routineData.routine_exercises.length > 0) {
                        const loaded: Exercise[] = routineData.routine_exercises.map((re: any, idx: number) => {
                            const targetSets = re.target_sets || 3;
                            const targetReps = re.target_reps ? String(re.target_reps) : '10';
                            const targetWeight = String(re.target_weight_kg ?? 0);

                            const setsArray: Set[] = [];
                            for (let s = 1; s <= targetSets; s++) {
                                setsArray.push({
                                    id: `${re.id || idx}-${s}`,
                                    weight: targetWeight,
                                    reps: targetReps,
                                    isCompleted: false
                                });
                            }

                            const restSecs = re.rest_seconds || re.exercise?.rest_seconds || 60;

                            return {
                                id: re.exercise_id || `re-${idx}`,
                                name: re.exercise?.name || re.exercise_name || `Exercise ${idx + 1}`,
                                restSeconds: restSecs,
                                sets: setsArray
                            };
                        });

                        setExercises(loaded);
                        return;
                    }
                }

                throw new Error('No routine exercises');
            } catch {
                Alert.alert('Workout unavailable', 'Could not load this routine. Please go back and try again.');
            }
        };

        fetchExercises();
    }, [id]);

    // Global Session Timer
    useEffect(() => {
        const interval = setInterval(() => {
            setSeconds(s => s + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Rest Timer
    useEffect(() => {
        if (!isResting || restSeconds <= 0) return;
        const timer = setTimeout(() => {
            if (restSeconds === 1) {
                setIsResting(false);
                setRestSeconds(60);
            } else {
                setRestSeconds(restSeconds - 1);
            }
        }, 1000);
        return () => clearTimeout(timer);
    }, [isResting, restSeconds]);

    const toggleSet = (exerciseId: string, setId: string) => {
        setExercises(prev => prev.map(ex => {
            if (ex.id !== exerciseId) return ex;
            return {
                ...ex,
                sets: ex.sets.map(s => {
                    if (s.id !== setId) return s;
                    const willComplete = !s.isCompleted;
                    if (willComplete) {
                        setIsResting(true);
                        setRestSeconds((ex as any).restSeconds || 60);
                    }
                    return { ...s, isCompleted: willComplete };
                })
            };
        }));
    };

    const updateSetWeight = (exerciseId: string, setId: string, weight: string) => {
        setExercises(prev => prev.map(ex => ex.id === exerciseId ? {
            ...ex,
            sets: ex.sets.map(s => s.id === setId ? { ...s, weight } : s)
        } : ex));
    };

    const updateSetReps = (exerciseId: string, setId: string, reps: string) => {
        setExercises(prev => prev.map(ex => ex.id === exerciseId ? {
            ...ex,
            sets: ex.sets.map(s => s.id === setId ? { ...s, reps } : s)
        } : ex));
    };

    const addSet = (exerciseId: string) => {
        setExercises(prev => prev.map(ex => {
            if (ex.id !== exerciseId) return ex;
            const lastSet = ex.sets[ex.sets.length - 1];
            const newSet: Set = {
                id: `${exerciseId}-${Date.now()}`,
                weight: lastSet ? lastSet.weight : '50',
                reps: lastSet ? lastSet.reps : '10',
                isCompleted: false
            };
            return { ...ex, sets: [...ex.sets, newSet] };
        }));
    };

    const addExercise = (name: string = 'New Exercise') => {
        const newEx: Exercise = {
            id: `custom-${Date.now()}`,
            name,
            sets: [
                { id: `c-${Date.now()}-1`, weight: '50', reps: '10', isCompleted: false },
                { id: `c-${Date.now()}-2`, weight: '50', reps: '10', isCompleted: false },
                { id: `c-${Date.now()}-3`, weight: '50', reps: '10', isCompleted: false },
            ]
        };
        setExercises(prev => [...prev, newEx]);
    };

    const handleFinish = () => {
        Alert.alert(
            "Finish Workout?",
            "Your progress will be saved to your history.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Finish",
                    onPress: async () => {
                        if (!user) return Alert.alert('Please log in to save.');
                        const completed = exercises.map(ex => ({
                            name: ex.name,
                            exerciseId: /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(ex.id) ? ex.id : undefined,
                            sets: ex.sets.filter(s => s.isCompleted).map(s => ({
                                weight: Number(s.weight), reps: Number(s.reps),
                            })),
                        })).filter(ex => ex.sets.length);
                        if (!completed.length) return Alert.alert('Complete at least one set to finish.');
                        try {
                            const saved = await saveWorkout(user.id, {
                                title: typeof title === 'string' ? title : 'Workout Session',
                                minutes: Math.max(1, Math.floor(seconds / 60)),
                                exercises: completed,
                            });
                            if (saved) router.replace('/(tabs)/my-fitness');
                        } catch (error) {
                            Alert.alert('Workout save failed', error instanceof Error ? error.message : 'Please try again.');
                        }
                    }
                }
            ]
        );
    };

    const handlePause = () => {
        Alert.alert(
            "Pause Session",
            "What would you like to do with your active workout session?",
            [
                { text: "Resume Workout", style: "cancel" },
                {
                    text: "Finish & Save",
                    onPress: () => {
                        // Call finish logic directly
                        const completedSetsCount = exercises.reduce((acc, ex) => acc + ex.sets.filter(s => s.isCompleted).length, 0);
                        if (completedSetsCount === 0) {
                            Alert.alert("No Completed Sets", "Complete at least one set to finish and save.");
                            return;
                        }
                        handleFinish();
                    }
                },
                {
                    text: "Discard Workout",
                    style: "destructive",
                    onPress: () => router.back()
                }
            ]
        );
    };

    return {
        title,
        seconds,
        exercises,
        isResting,
        setIsResting,
        restSeconds,
        toggleSet,
        updateSetWeight,
        updateSetReps,
        addSet,
        addExercise,
        handleFinish,
        handlePause,
        handleBack: handlePause,
    };
}
