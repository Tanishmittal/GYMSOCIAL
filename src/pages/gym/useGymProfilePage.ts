import { formatGymDetail } from '@/domains';
import { GymService } from '@/services/gym.service';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

export function useGymProfilePage() {
    const { id } = useLocalSearchParams();
    const [gymData, setGymData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        const loadGym = async () => {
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
        };

        loadGym();
    }, [id]);

    return {
        id,
        gymData,
        loading,
        error,
    };
}
