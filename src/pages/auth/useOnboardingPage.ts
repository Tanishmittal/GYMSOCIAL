import { useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

export type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function useOnboardingPage() {
    const { user, refreshProfile } = useAuth();
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [avatar, setAvatar] = useState<string | null>(null);
    const [displayName, setDisplayName] = useState('');
    const [username, setUsername] = useState('');
    const [dob, setDob] = useState('');
    const [calculatedAge, setCalculatedAge] = useState<number | null>(null);

    const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
    const [usernameError, setUsernameError] = useState<string | null>(null);
    const [dobError, setDobError] = useState<string | null>(null);

    const debounceTimerRef = useRef<any>(null);

    // Clean up timer on unmount
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]?.uri) {
                setAvatar(result.assets[0].uri);
            }
        } catch (e) {
            console.error('Failed to pick image:', e);
            Alert.alert('Error', 'Could not access photo library');
        }
    };

    const removeAvatar = () => {
        setAvatar(null);
    };

    const handleDisplayNameChange = (val: string) => {
        setDisplayName(val);
    };

    const handleUsernameChange = (val: string) => {
        const cleaned = val.toLowerCase().replace(/[^a-z0-9_.]/g, '');
        setUsername(cleaned);

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        if (!cleaned) {
            setUsernameStatus('idle');
            setUsernameError(null);
            return;
        }

        if (cleaned.length < 3) {
            setUsernameStatus('invalid');
            setUsernameError('Username must be at least 3 characters');
            return;
        }

        if (cleaned.length > 24) {
            setUsernameStatus('invalid');
            setUsernameError('Username cannot exceed 24 characters');
            return;
        }

        setUsernameStatus('checking');
        setUsernameError(null);

        debounceTimerRef.current = setTimeout(async () => {
            try {
                const available = await AuthService.checkUsernameAvailable(cleaned);
                if (available) {
                    setUsernameStatus('available');
                    setUsernameError(null);
                } else {
                    setUsernameStatus('taken');
                    setUsernameError('Username is already taken');
                }
            } catch {
                setUsernameStatus('idle');
            }
        }, 400);
    };

    const handleDobChange = (input: string) => {
        // Only allow digits and hyphens
        const digitsOnly = input.replace(/\D/g, '');
        let formatted = '';

        if (digitsOnly.length <= 2) {
            formatted = digitsOnly;
        } else if (digitsOnly.length <= 4) {
            formatted = `${digitsOnly.slice(0, 2)}-${digitsOnly.slice(2)}`;
        } else {
            formatted = `${digitsOnly.slice(0, 2)}-${digitsOnly.slice(2, 4)}-${digitsOnly.slice(4, 8)}`;
        }

        setDob(formatted);

        if (formatted.length < 10) {
            setCalculatedAge(null);
            setDobError(null);
            return;
        }

        // Validate complete DD-MM-YYYY
        const day = parseInt(formatted.slice(0, 2), 10);
        const month = parseInt(formatted.slice(3, 5), 10);
        const year = parseInt(formatted.slice(6, 10), 10);

        if (day < 1 || day > 31 || month < 1 || month > 12) {
            setCalculatedAge(null);
            setDobError('Please enter a valid date (DD-MM-YYYY)');
            return;
        }

        const birthDate = new Date(year, month - 1, day);
        if (
            birthDate.getFullYear() !== year ||
            birthDate.getMonth() !== month - 1 ||
            birthDate.getDate() !== day
        ) {
            setCalculatedAge(null);
            setDobError('Please enter a valid calendar date');
            return;
        }

        const today = new Date();
        if (birthDate > today) {
            setCalculatedAge(null);
            setDobError('Date cannot be in the future');
            return;
        }

        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        if (age < 13) {
            setCalculatedAge(age);
            setDobError('You must be at least 13 years old');
            return;
        }

        if (age > 120) {
            setCalculatedAge(null);
            setDobError('Please enter a realistic birth year');
            return;
        }

        setCalculatedAge(age);
        setDobError(null);
    };

    const isFormValid = Boolean(
        displayName.trim().length >= 2 &&
        username.trim().length >= 3 &&
        usernameStatus === 'available' &&
        dob.length === 10 &&
        !dobError &&
        calculatedAge !== null &&
        calculatedAge >= 13
    );

    const handleComplete = async () => {
        if (!user) {
            Alert.alert('Session Expired', 'Please log in again.');
            router.replace('/(auth)/login');
            return;
        }

        if (!displayName.trim()) {
            Alert.alert('Required', 'Please enter your display name.');
            return;
        }

        if (usernameStatus !== 'available') {
            Alert.alert('Invalid Username', usernameError || 'Please choose an available username.');
            return;
        }

        if (!dob || dobError || calculatedAge === null) {
            Alert.alert('Invalid Date of Birth', dobError || 'Please enter a valid date of birth (DD-MM-YYYY).');
            return;
        }

        setLoading(true);

        try {
            await AuthService.acceptRules(user.id);
            let avatarUrl: string | undefined = undefined;

            if (avatar) {
                if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
                    avatarUrl = avatar;
                } else {
                    const { data: uploadedUrl, error: uploadError } = await StorageService.uploadImage(
                        'avatars',
                        'profiles',
                        avatar
                    );
                    if (!uploadError && uploadedUrl) {
                        avatarUrl = uploadedUrl;
                    }
                }
            }

            // Convert DD-MM-YYYY to ISO YYYY-MM-DD for database
            const parts = dob.split('-');
            const isoDob = parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : dob;

            const { error } = await AuthService.completeOnboarding(
                user.id,
                {
                    full_name: displayName.trim(),
                    username: username.trim().toLowerCase(),
                    avatar_url: avatarUrl,
                    age: calculatedAge,
                    dob: isoDob,
                }
            );

            if (error) {
                console.error('Complete onboarding error:', error);
                Alert.alert('Setup Failed', error.message || 'Could not complete profile setup. Please try again.');
                return;
            }

            await refreshProfile();
            router.replace('/(tabs)');
        } catch (e: any) {
            console.error('Onboarding exception:', e);
            Alert.alert('Error', e.message || 'An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    return {
        loading,
        avatar,
        pickImage,
        removeAvatar,
        displayName,
        handleDisplayNameChange,
        username,
        handleUsernameChange,
        usernameStatus,
        usernameError,
        dob,
        handleDobChange,
        dobError,
        calculatedAge,
        isFormValid,
        handleComplete,
    };
}
