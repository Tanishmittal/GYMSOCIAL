import { NutritionService } from '@/services/nutrition.service';
import { localDateKey } from '@/utils/date';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

export function useDailyWater(userId: string | undefined, day: string) {
    const [saved, setSaved] = useState<{ key: string; ml: number }>();
    const key = userId + '/' + day;
    const readVersion = useRef(0);
    const focusedKey = useRef<string | null>(null);

    useFocusEffect(useCallback(() => {
        if (!userId) return;
        focusedKey.current = key;
        const version = ++readVersion.current;
        void NutritionService.getDailyMetrics(userId, day).then(({ data, error }) => {
            if (version !== readVersion.current) return;
            if (error) throw error;
            setSaved({ key, ml: data.water_intake ?? 0 });
        }).catch(() => {
            if (version === readVersion.current) Alert.alert('Could not load water intake', 'Please check your connection.');
        });
        return () => {
            focusedKey.current = null;
            readVersion.current++;
        };
    }, [userId, day, key]));

    const adjustWater = async (amountMl: number) => {
        if (!userId || day !== localDateKey()) return;
        try {
            const { data, error } = await NutritionService.updateWaterIntake(userId, day, amountMl);
            if (error || !data) throw error;
            if (focusedKey.current === key) {
                readVersion.current++;
                setSaved({ key, ml: data.water_intake });
            }
        } catch {
            Alert.alert('Could not save water intake', 'Please check your total and try again.');
        }
    };
    const confirmedWaterMl = saved?.key === key ? saved.ml : undefined;
    return { waterMl: confirmedWaterMl ?? 0, confirmedWaterMl, adjustWater };
}
