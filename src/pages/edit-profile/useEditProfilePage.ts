import { useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { ProfileService } from '@/services/profile.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

export type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function useEditProfilePage() {
    const router = useRouter();
    const { user } = useAuth();

    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [originalUsername, setOriginalUsername] = useState('');
    const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
    const [usernameError, setUsernameError] = useState<string | null>(null);
    const [bio, setBio] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [initialLoading, setInitialLoading] = useState(true);
    const [loading, setLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!user) return;
        let active = true;

        const loadProfile = async () => {
            try {
                const { data } = await ProfileService.getProfile(user.id);
                if (active && data) {
                    const loadedUsername = (data.username || '').replace(/^@/, '').toLowerCase();
                    setName(data.name || '');
                    setUsername(loadedUsername);
                    setOriginalUsername(loadedUsername);
                    setBio(data.bio || '');
                    setAvatarUrl(data.avatar || '');
                }
            } catch (err) {
                console.error('Failed to load profile for editing:', err);
            } finally {
                if (active) setInitialLoading(false);
            }
        };

        const pendingLoad = setTimeout(() => {
            setInitialLoading(true);
            void loadProfile();
        }, 0);
        return () => {
            active = false;
            clearTimeout(pendingLoad);
        };
    }, [user]);

    const handleUsernameChange = (val: string) => {
        const cleaned = val.toLowerCase().replace(/[^a-z0-9_.]/g, '');
        setUsername(cleaned);

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        if (!cleaned) {
            setUsernameStatus('invalid');
            setUsernameError('Username is required');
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

        if (cleaned === originalUsername) {
            setUsernameStatus('idle');
            setUsernameError(null);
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

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });

            if (!result.canceled && result.assets?.[0]?.uri) {
                const uri = result.assets[0].uri;
                setIsUploading(true);

                const { data: publicUrl, error: uploadError } = await StorageService.uploadImage(
                    'avatars',
                    'profiles',
                    uri
                );

                if (uploadError) throw uploadError;
                if (publicUrl) {
                    setAvatarUrl(publicUrl);
                }
            }
        } catch (error: any) {
            console.error('Photo upload failed:', error);
            Alert.alert('Upload Error', error.message || 'Failed to upload profile photo');
        } finally {
            setIsUploading(false);
        }
    };

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const handleSave = async () => {
        if (!user || loading || isUploading) return;

        const trimmedName = name.trim();
        const trimmedUsername = username.trim().replace(/^@/, '').toLowerCase();

        if (!trimmedName) {
            Alert.alert('Invalid Name', 'Please enter your name.');
            return;
        }
        if (!trimmedUsername || trimmedUsername.length < 3 || trimmedUsername.length > 24) {
            Alert.alert('Invalid Username', 'Username must be between 3 and 24 characters.');
            return;
        }
        if (usernameStatus === 'taken') {
            Alert.alert('Username Taken', 'Please choose a different username.');
            return;
        }
        if (usernameStatus === 'checking') {
            return;
        }

        setLoading(true);
        try {
            const { error } = await ProfileService.updateProfile(user.id, {
                name: trimmedName,
                username: trimmedUsername,
                bio: bio.trim(),
                avatar: avatarUrl,
            });

            if (error) {
                Alert.alert('Update Failed', error.message || 'Could not update profile. Please try again.');
            } else {
                safelyBack();
            }
        } catch (err: any) {
            Alert.alert('Update Failed', err.message || 'An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    return {
        name,
        setName,
        username,
        setUsername: handleUsernameChange,
        usernameStatus,
        usernameError,
        bio,
        setBio,
        avatarUrl,
        setAvatarUrl,
        initialLoading: Boolean(user && initialLoading),
        loading,
        isUploading,
        pickImage,
        handleSave,
        handleCancel: safelyBack,
    };
}
