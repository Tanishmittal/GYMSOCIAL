import { useLocalSearchParams, useRouter } from 'expo-router';

// Mock Data for a specific exercise
const MOCK_HISTORY = [
    { date: 'Dec 20', weight: '245 lbs', volume: '2,940 lbs', pr: true },
    { date: 'Dec 13', weight: '235 lbs', volume: '2,820 lbs', pr: false },
    { date: 'Dec 06', weight: '235 lbs', volume: '2,700 lbs', pr: false },
    { date: 'Nov 29', weight: '225 lbs', volume: '2,400 lbs', pr: true },
];

export function useRecordDetailPage() {
    const router = useRouter();
    const { id, name = 'Bench Press' } = useLocalSearchParams();

    return {
        id,
        name,
        history: MOCK_HISTORY,
        handleBack: () => router.back(),
    };
}
