import { useAuth } from '@/services/auth-context';
import { supabase } from '@/services/client';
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
    sets: Set[];
}

export function useWorkoutPlayerPage() {
    const router = useRouter();
    const { id, title = 'Active Session' } = useLocalSearchParams();
    const { user } = useAuth();

    const [seconds, setSeconds] = useState(0);
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [isResting, setIsResting] = useState(false);
    const [restSeconds, setRestSeconds] = useState(60);
    const [startedAt] = useState(new Date().toISOString());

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
                            const targetWeight = re.target_weight_kg ? String(re.target_weight_kg) : '50';

                            const setsArray: Set[] = [];
                            for (let s = 1; s <= targetSets; s++) {
                                setsArray.push({
                                    id: `${re.id || idx}-${s}`,
                                    weight: targetWeight,
                                    reps: targetReps,
                                    isCompleted: false
                                });
                            }

                            return {
                                id: re.exercise_id || `re-${idx}`,
                                name: re.exercise?.name || `Exercise ${idx + 1}`,
                                sets: setsArray
                            };
                        });

                        setExercises(loaded);
                        return;
                    }
                }

                // Fallback: Fetch general exercises from exercises table
                const { data } = await supabase
                    .from('exercises')
                    .select('id, name')
                    .limit(5);

                if (data && data.length > 0) {
                    const loaded: Exercise[] = data.map((ex: any) => ({
                        id: ex.id,
                        name: ex.name,
                        sets: [
                            { id: `${ex.id}-1`, weight: '50', reps: '10', isCompleted: false },
                            { id: `${ex.id}-2`, weight: '60', reps: '8', isCompleted: false },
                            { id: `${ex.id}-3`, weight: '70', reps: '6', isCompleted: false },
                        ]
                    }));
                    setExercises(loaded);
                } else {
                    setExercises([
                        {
                            id: 'default-1',
                            name: 'Barbell Bench Press',
                            sets: [
                                { id: 's1', weight: '60', reps: '10', isCompleted: false },
                                { id: 's2', weight: '70', reps: '8', isCompleted: false },
                            ]
                        }
                    ]);
                }
            } catch (err) {
                console.error('Failed to load exercises:', err);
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
        let interval: any;
        if (isResting && restSeconds > 0) {
            interval = setInterval(() => {
                setRestSeconds(s => s - 1);
            }, 1000);
        } else if (restSeconds === 0) {
            setIsResting(false);
            setRestSeconds(60);
        }
        return () => clearInterval(interval);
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
                        setRestSeconds(60);
                    }
                    return { ...s, isCompleted: willComplete };
                })
            };
        }));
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
                        if (user?.id) {
                            try {
                                const { data: session, error: sErr } = await supabase
                                    .from('workout_sessions')
                                    .insert({
                                        user_id: user.id,
                                        title: typeof title === 'string' ? title : 'Workout Session',
                                        started_at: startedAt,
                                        ended_at: new Date().toISOString()
                                    })
                                    .select()
                                    .single();

                                if (sErr) throw sErr;

                                if (session?.id) {
                                    for (const ex of exercises) {
                                        const completedSets = ex.sets.filter(s => s.isCompleted);
                                        if (completedSets.length > 0) {
                                            const isExerciseUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ex.id);
                                            const { data: log, error: logErr } = await supabase
                                                .from('exercise_logs')
                                                .insert({
                                                    session_id: session.id,
                                                    exercise_id: isExerciseUUID ? ex.id : null,
                                                    exercise_name: ex.name
                                                })
                                                .select()
                                                .single();

                                            if (logErr) {
                                                console.error('Error creating exercise log:', logErr);
                                                continue;
                                            }

                                            if (log?.id) {
                                                const setRecords = completedSets.map((s, idx) => ({
                                                    exercise_log_id: log.id,
                                                    set_number: idx + 1,
                                                    weight_kg: parseFloat(s.weight) || 0,
                                                    reps: parseInt(s.reps) || 0,
                                                    is_pr: false
                                                }));
                                                await supabase.from('sets').insert(setRecords);
                                            }
                                        }
                                    }
                                }
                            } catch (e) {
                                console.error('Error saving workout session:', e);
                            }
                        }
                        router.push('/(tabs)/my-fitness');
                    }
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
        handleFinish,
        handleBack: () => router.back(),
    };
}
