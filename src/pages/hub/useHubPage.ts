import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { useEffect, useState } from 'react';

interface ManagedGym {
    id: string;
    name: string;
    avatar: string | undefined;
}

interface GymLoadResult {
    ownerId: string;
    gyms: ManagedGym[] | null;
    failed: boolean;
}

const EMPTY_GYMS: ManagedGym[] = [];

export function useHubPage(enabled = true) {
    const { user, loading: authLoading } = useAuth();
    const ownerId = user?.id;
    const [result, setResult] = useState<GymLoadResult | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!enabled || !ownerId) return;
        const controller = new AbortController();
        const markFailed = () => setResult(previous => ({
            ownerId,
            gyms: previous?.ownerId === ownerId ? previous.gyms : null,
            failed: true,
        }));
        const timer = setTimeout(() => {
            controller.abort();
            markFailed();
        }, 8000);

        void GymService.listManagedGymSummaries(ownerId, controller.signal).then(({ data, error }) => {
            if (controller.signal.aborted) return;
            if (error) throw error;
            const gyms = (data ?? []).map(gym => ({
                id: gym.id,
                name: gym.name,
                avatar: gym.config?.logoUrl || gym.image_url || undefined,
            }));
            setResult({ ownerId, gyms, failed: false });
        }).catch(error => {
            if (controller.signal.aborted) return;
            console.error('Failed to load managed gyms:', error);
            markFailed();
        }).finally(() => clearTimeout(timer));

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [enabled, ownerId, attempt]);

    const current = result?.ownerId === ownerId ? result : null;
    const myGyms = current?.gyms ?? EMPTY_GYMS;

    const loadMyGyms = () => {
        setResult(previous => previous?.gyms && previous.ownerId === ownerId ? previous : null);
        setAttempt(value => value + 1);
    };

    return {
        myGyms,
        hasGyms: myGyms.length > 0,
        gymCount: myGyms.length,
        loading: enabled && (authLoading || Boolean(ownerId && !current)),
        gymsError: !ownerId || Boolean(current?.failed && !current.gyms),
        loadMyGyms,
    };
}
