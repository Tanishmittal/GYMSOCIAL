import { DEFAULT_USER_TITLE } from '@/constants/config';
import { useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { useRouter } from 'expo-router';
import { useState } from 'react';

export function useOnboardingPage() {
    const { user, refreshProfile } = useAuth();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    // Step 1: Avatar
    const [avatar, setAvatar] = useState<string | null>(null);

    // Step 2: Profile Info
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [bio, setBio] = useState('');
    const [title, setTitle] = useState('');
    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);

    // Step 3: Goals
    const [isTrainer, setIsTrainer] = useState(false);
    const [selectedGoals, setSelectedGoals] = useState<string[]>([]);

    const checkUsername = async (val: string) => {
        setUsername(val);
        if (val.length > 2) {
            const available = await AuthService.checkUsernameAvailable(val);
            setUsernameAvailable(available);
        } else {
            setUsernameAvailable(null);
        }
    };

    const handleComplete = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const { error } = await AuthService.completeOnboarding(user.id, {
                full_name: fullName,
                username: username,
                avatar_url: avatar || undefined,
                bio: bio,
                title: title || DEFAULT_USER_TITLE,
                is_trainer: isTrainer
            });

            if (error) throw error;

            await refreshProfile();
            router.replace('/(tabs)');
        } catch (e) {
            console.error('Onboarding failed', e);
        } finally {
            setLoading(false);
        }
    };

    const handleNext = () => {
        if (step < 3) setStep(step + 1);
        else handleComplete();
    };

    return {
        step,
        setStep,
        loading,
        avatar,
        setAvatar,
        fullName,
        setFullName,
        username,
        checkUsername,
        bio,
        setBio,
        title,
        setTitle,
        usernameAvailable,
        isTrainer,
        setIsTrainer,
        selectedGoals,
        setSelectedGoals,
        handleNext,
    };
}
