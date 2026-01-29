import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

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
