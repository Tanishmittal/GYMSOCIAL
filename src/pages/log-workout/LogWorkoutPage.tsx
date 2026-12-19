import { LogWorkoutModal } from '@/pages/my-fitness/_widgets/log-workout-modal';
import { useRouter } from 'expo-router';

export function LogWorkoutPage() {
    const router = useRouter();
    return <LogWorkoutModal visible onClose={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)/my-fitness');
    }} />;
}
