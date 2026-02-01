import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export function useEditProfilePage() {
    const router = useRouter();
    const { user } = useAuth();

    const [name, setName] = useState('');
    const [username, setUsername] = useState('');
    const [title, setTitle] = useState('');
    const [bio, setBio] = useState('');
    const [website, setWebsite] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [specialties, setSpecialties] = useState<string[]>([]);
    const [certifications, setCertifications] = useState<string[]>([]);
    const [isTrainer, setIsTrainer] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        if (!user) return;

        const loadProfile = async () => {
            const { data } = await ProfileService.getProfile(user.id);
            if (data) {
                setName(data.name || '');
                setUsername(data.username || '');
                setTitle(data.title || '');
                setBio(data.bio || '');
                setAvatarUrl(data.avatar || '');
                setSpecialties(data.specialties || []);
                setCertifications(data.certifications || []);
                setIsTrainer(data.isTrainer || false);
            }
        };

        loadProfile();
    }, [user]);

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
            });

            if (!result.canceled) {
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

    return {
        name,
        setName,
        username,
        setUsername,
        title,
        setTitle,
        bio,
        setBio,
        website,
        setWebsite,
        avatarUrl,
        setAvatarUrl,
        specialties,
        setSpecialties,
        certifications,
        setCertifications,
        isTrainer,
        loading,
        isUploading,
        pickImage,
        handleSave: async () => {
            if (!user) return;
            setLoading(true);
            const { error } = await ProfileService.updateProfile(user.id, {
                name,
                username,
                title,
                bio,
                avatar: avatarUrl,
                specialties,
                certifications
            } as any);

            if (error) {
                console.error('Update failed:', error);
            } else {
                safelyBack();
            }
            setLoading(false);
        },
        handleCancel: safelyBack,
    };
}
