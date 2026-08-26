import { useAuth } from '@/services/auth-context';
import { supabase } from '@/services/client';
import { FitnessService } from '@/services/fitness.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export function useRecordDetailPage() {
    const router = useRouter();
    const { id, name = 'Bench Press' } = useLocalSearchParams();
    const { user } = useAuth();
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            if (!user?.id) return;
            setLoading(true);

            try {
                const exerciseName = typeof name === 'string' ? name : 'Bench Press';

                if (exerciseName.toLowerCase().includes('weight') || exerciseName.toLowerCase().includes('body')) {
                    const { data: weightLogs } = await FitnessService.getBodyWeightHistory(user.id);
                    if (weightLogs && weightLogs.length > 0) {
                        const formattedWeight = weightLogs.map((w: any) => ({
                            date: new Date(w.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                            weightVal: Math.round(w.weight_kg * 2.20462),
                            weight: `${Math.round(w.weight_kg * 2.20462)} lbs (${w.weight_kg} kg)`,
                            volume: `Weigh-in`,
                            pr: false
                        })).reverse();
                        setHistory(formattedWeight);
                        return;
                    }
                }

                const { data } = await supabase
                    .from('exercise_logs')
                    .select(`
                        id,
                        exercise_name,
                        created_at,
                        session:workout_sessions!session_id(user_id, started_at),
                        sets(weight, reps, is_pr)
                    `)
                    .ilike('exercise_name', `%${exerciseName}%`)
                    .order('created_at', { ascending: false });

                const userLogs = (data || []).filter((log: any) => log.session?.user_id === user.id);

                let globalMaxWeight = 0;
                let globalEst1RM = 0;

                const formatted = userLogs.map((log: any) => {
                    const sets = log.sets || [];
                    // Convert kg to lbs for display
                    const setsLbs = sets.map((s: any) => ({
                        weight: Math.round((s.weight || 0) * 2.20462),
                        reps: s.reps || 0,
                        is_pr: s.is_pr || false
                    }));

                    const maxWeight = Math.max(...setsLbs.map((s: any) => s.weight), 0);
                    if (maxWeight > globalMaxWeight) globalMaxWeight = maxWeight;

                    // Epley 1RM calculation: weight * (1 + reps / 30)
                    setsLbs.forEach((s: any) => {
                        if (s.weight > 0 && s.reps > 0) {
                            const oneRM = s.reps === 1 ? s.weight : Math.round(s.weight * (1 + s.reps / 30));
                            if (oneRM > globalEst1RM) globalEst1RM = oneRM;
                        }
                    });

                    const totalVolume = setsLbs.reduce((sum: number, s: any) => sum + (s.weight * s.reps), 0);
                    const hasPr = setsLbs.some((s: any) => s.is_pr);

                    const dateStr = log.created_at
                        ? new Date(log.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                        : 'Recent';

                    return {
                        date: dateStr,
                        weightVal: maxWeight,
                        weight: `${maxWeight} lbs`,
                        volume: `${totalVolume.toLocaleString()} lbs`,
                        pr: hasPr
                    };
                });

                setHistory(formatted);
            } catch (err) {
                console.error('Failed to fetch exercise history:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [user?.id, name]);

    return {
        id,
        name,
        history,
        loading,
        handleBack: () => router.back(),
    };
}
