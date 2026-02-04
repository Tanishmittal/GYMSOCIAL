import { formatGymDetail } from '@/domains';
import { GymService } from '@/services/gym.service';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

export function useGymProfilePage() {
    const { id } = useLocalSearchParams();
    const navigation = useNavigation();
    const [gymData, setGymData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadGym = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error: fetchError } = await GymService.getGym(id as string);
            if (fetchError) throw fetchError;
            if (data) {
                setGymData(formatGymDetail(data));
            }
        } catch (err: any) {
            console.error('Error loading gym:', err);
            setError(err.message || 'Failed to load gym details');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (!id) return;
        loadGym();
    }, [id, loadGym]);

    // Re-fetch when the screen comes into focus (e.g. after adding a review)
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            if (id) loadGym();
        });
        return unsubscribe;
    }, [navigation, id, loadGym]);

    return {
        id,
        gymData,
        loading,
        error,
    };
}
