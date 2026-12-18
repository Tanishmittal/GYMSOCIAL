import { localDateKey } from '@/utils/date';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useLocalDay() {
    const [day, setDay] = useState(() => localDateKey());
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const refresh = () => {
            clearTimeout(timer);
            const now = new Date();
            setDay(localDateKey(now));
            const midnight = new Date(now);
            midnight.setHours(24, 0, 0, 0);
            timer = setTimeout(refresh, midnight.getTime() - now.getTime());
        };
        refresh();
        const subscription = AppState.addEventListener('change', state => {
            if (state === 'active') refresh();
        });
        return () => {
            clearTimeout(timer);
            subscription.remove();
        };
    }, []);
    return day;
}
