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

const MOCK_ACTIVE_WORKOUT: Exercise[] = [
    {
        id: 'e1',
        name: 'Barbell Bench Press',
        sets: [
            { id: 's1', weight: '135', reps: '12', isCompleted: true },
            { id: 's2', weight: '135', reps: '10', isCompleted: false },
            { id: 's3', weight: '135', reps: '8', isCompleted: false },
        ]
    },
    {
        id: 'e2',
        name: 'Incline Dumbbell Fly',
        sets: [
            { id: 's4', weight: '45', reps: '12', isCompleted: false },
            { id: 's5', weight: '45', reps: '12', isCompleted: false },
        ]
    }
];

export function useWorkoutPlayerPage() {
    const router = useRouter();
    const { id, title = 'Active Session' } = useLocalSearchParams();

    const [seconds, setSeconds] = useState(0);
    const [exercises, setExercises] = useState(MOCK_ACTIVE_WORKOUT);
    const [isResting, setIsResting] = useState(false);
    const [restSeconds, setRestSeconds] = useState(60);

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
                { text: "Finish", onPress: () => router.push('/(tabs)/my-fitness') }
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
