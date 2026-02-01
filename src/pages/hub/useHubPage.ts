import { GymService } from '@/services/gym.service';
import { Gym } from '@/types';
import { useEffect, useState } from 'react';

export function useHubPage() {
    const [myGyms, setMyGyms] = useState<Gym[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadMyGyms = async () => {
            try {
                const { data } = await GymService.getMyGyms();
                if (data) setMyGyms(data as unknown as Gym[]);
            } catch (error) {
                console.error('Failed to load my gyms in hub:', error);
            } finally {
                setLoading(false);
            }
        };

        loadMyGyms();
    }, []);

    const hasGyms = myGyms.length > 0;
    const gymCount = myGyms.length;

    return {
        myGyms,
        hasGyms,
        gymCount,
        loading
    };
}
