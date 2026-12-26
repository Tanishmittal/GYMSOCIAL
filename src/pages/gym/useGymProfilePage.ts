import { formatGymDetail } from '@/domains';
import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { withTimeout } from '@/utils/with-timeout';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useGymProfilePage() {
    const { id } = useLocalSearchParams();
    const gymId = Array.isArray(id) ? id[0] : (id as string | undefined);
    const request = useRef(0);
    const navigation = useNavigation();
    const [gymData, setGymData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadGym = useCallback(async (isBackground = false) => {
        const id = ++request.current;
        if (!gymId) { setError('Gym not found'); setLoading(false); return; }
        if (!isBackground) {
            setLoading(true);
        }
        setError(null);
        try {
            const { data, error: fetchError } = await withTimeout(GymService.getGym(gymId));
            if (fetchError) {
                // .single() returns PGRST116 when no row matches (bad/expired id)
                if ((fetchError as any).code === 'PGRST116') {
                    throw new Error('Gym not found');
                }
                throw fetchError;
            }
            if (data) {
                const { isOwner } = await withTimeout(GymService.isGymOwner(gymId, data.owner_id));
                if (id !== request.current) return;
                const formatted = formatGymDetail(data);
                if (formatted) {
                    formatted.isOwner = isOwner;
                }
                setGymData(formatted);
            }
        } catch (err: any) {
            if (id !== request.current) return;
            setError(err.message || 'Failed to load gym details');
        } finally {
            if (id === request.current) setLoading(false);
        }
    }, [gymId]);

    useEffect(() => {
        const pendingLoad = setTimeout(() => {
            void loadGym(false);
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [gymId, loadGym]);

    // Re-fetch in background when the screen comes into focus without full-screen flash
    useEffect(() => {
        let isInitial = true;
        const unsubscribe = navigation.addListener('focus', () => {
            if (isInitial) {
                isInitial = false;
                return;
            }
            if (gymId) loadGym(true);
        });
        return unsubscribe;
    }, [navigation, gymId, loadGym]);

    return {
        id: gymId,
        gymData,
        loading,
        error,
        refetch: () => loadGym(false),
    };
}
