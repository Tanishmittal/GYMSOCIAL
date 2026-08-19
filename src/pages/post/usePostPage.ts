import { GymService } from '@/services/gym.service';
import { SocialService } from '@/services/social.service';
import { StorageService } from '@/services/storage.service';
import { useNavigation } from '@/ui-state/navigation-context';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';

interface MyGym {
    id: string;
    name: string;
    config?: { logoUrl?: string };
    image_url?: string;
}

export function usePostPage() {
    const { setHideHeader } = useNavigation();
    const router = useRouter();
    const [caption, setCaption] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [location, setLocation] = useState('');
    const [stats, setStats] = useState<{ label: string; value: string }[]>([]);
    const [isPR, setIsPR] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSuccess, setIsSuccess] = useState(false);

    // Gym identity selection
    const [myGyms, setMyGyms] = useState<MyGym[]>([]);
    const [selectedGymId, setSelectedGymId] = useState<string | null>(null);

    // Hide global header on focus
    useFocusEffect(
        useCallback(() => {
            setHideHeader(true);
        }, [setHideHeader])
    );

    // Fetch user's owned gyms for identity selector
    useEffect(() => {
        const loadMyGyms = async () => {
            const { data } = await GymService.getMyGyms();
            setMyGyms(data || []);
        };
        loadMyGyms();
    }, []);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera access is required to take photos.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!image) {
            Alert.alert("Error", "An image or video is required to share a post");
            return;
        }

        setIsLoading(true);
        let imageUrl = '';

        try {
            // 1. Upload image if exists
            if (image) {
                setUploadProgress(0.1);
                const { data, error: uploadError } = await StorageService.uploadImage('posts', 'feed', image);
                if (uploadError) throw uploadError;
                imageUrl = data || '';
                setUploadProgress(0.5);
            }

            // 2. Prepare stats - merge PR marker if needed
            const finalStats = [...stats];
            if (isPR) {
                finalStats.push({ label: 'Personal Record', value: 'Achieved' });
            }

            // 3. Create post (with optional gym identity)
            const { data, error } = await SocialService.createPost(
                caption,
                imageUrl,
                finalStats,
                location,
                selectedGymId || undefined
            );
            if (error) throw error;

            setUploadProgress(1);
            setIsSuccess(true);
            // Alert removed in favor of isSuccess state
        } catch (err) {
            console.error('Error sharing post:', err);
            Alert.alert("Error", (err as Error).message || "Failed to share post");
        } finally {
            setIsLoading(false);
            setUploadProgress(0);
        }
    };

    return {
        caption,
        setCaption,
        image,
        setImage,
        location,
        setLocation,
        stats,
        setStats,
        isPR,
        setIsPR,
        pickImage,
        takePhoto,
        handleSave,
        isLoading,
        uploadProgress,
        isSuccess,
        setIsSuccess,
        myGyms,
        selectedGymId,
        setSelectedGymId
    };
}
