import { EventService } from '@/services/event.service';
import { GymService } from '@/services/gym.service';
import { Gym } from '@/types';
import { useEffect, useState } from 'react';

export function useHubPage() {
    const [myGyms, setMyGyms] = useState<Gym[]>([]);
    const [nextEventId, setNextEventId] = useState<string | null>(null);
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

        const loadNextEvent = async () => {
            const { data } = await EventService.getEvents(1);
            if (data && data.length > 0) {
                setNextEventId(data[0].id);
            }
        };

        loadMyGyms();
        loadNextEvent();
    }, []);

    const hasGyms = myGyms.length > 0;
    const gymCount = myGyms.length;

    return {
        myGyms,
        hasGyms,
        gymCount,
        nextEventId,
        loading
    };
}
