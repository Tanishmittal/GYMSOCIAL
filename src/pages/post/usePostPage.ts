import { GymService } from '@/services/gym.service';
import { SocialService } from '@/services/social.service';
import { StorageService } from '@/services/storage.service';
import { useNavigation } from '@/ui-state/navigation-context';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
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
    const [caption, setCaption] = useState('');
    const [photo, setPhoto] = useState<{ uri: string } | null>(null);
    const image = photo?.uri ?? null;
    const [location, setLocation] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isSuccess, setIsSuccess] = useState(false);
    const [postError, setPostError] = useState<string | null>(null);

    const selectImage = (uri: string | null) => {
        setPhoto(uri ? { uri } : null);
        setPostError(null);
    };

    // Gym identity selection
    const [myGyms, setMyGyms] = useState<MyGym[]>([]);
    const { gymId } = useLocalSearchParams<{ gymId?: string }>();
    const [selectedGymId, setSelectedGymId] = useState<string | null>(gymId || null);
    const identityReady = !selectedGymId || myGyms.some(gym => gym.id === selectedGymId);
    const canPublish = identityReady && (!!image || (!!selectedGymId && !!caption.trim()));

    // Hide global header on focus
    useFocusEffect(
        useCallback(() => {
            setHideHeader(true);
        }, [setHideHeader])
    );

    // Fetch user's owned gyms for identity selector
    useEffect(() => {
        const loadMyGyms = async () => {
            const { data, error } = await GymService.getMyGyms();
            if (gymId && (error || !data?.some(gym => gym.id === gymId))) {
                setPostError('Could not confirm this gym. Reopen the gym profile and try again.');
            }
            setMyGyms(data || []);
        };
        void loadMyGyms();
    }, [gymId]);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.8,
        });

        if (!result.canceled) {
            selectImage(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera access is required to take photos.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: false,
            quality: 0.8,
        });

        if (!result.canceled) {
            selectImage(result.assets[0].uri);
        }
    };

    const handleSave = async (taggedIds: string[] = []) => {
        if (isLoading || !identityReady) return;
        if (!canPublish) {
            setPostError('Add a photo before sharing your post.');
            return;
        }

        setPostError(null);
        setIsLoading(true);
        let imageUrl = '';

        try {
            // 1. Upload image if exists
            if (image) {
                setUploadProgress(0.1);
                try {
                    const { data, error: uploadError } = await StorageService.uploadImage('posts', 'feed', image);
                    if (uploadError || !data) throw uploadError || new Error('Missing photo URL.');
                    imageUrl = data;
                } catch (error) {
                    console.error('Could not prepare post photo:', error);
                    setPostError('Could not upload the photo. Try again or choose a different photo.');
                    return;
                }
                setUploadProgress(0.5);
            }

            const { error } = await SocialService.createPost(
                caption,
                imageUrl,
                undefined,
                location,
                selectedGymId || undefined,
                taggedIds
            );
            if (error) throw error;

            setUploadProgress(1);
            setIsSuccess(true);
            // Alert removed in favor of isSuccess state
        } catch (err) {
            console.error('Error sharing post:', err);
            const tagColumnMissing = taggedIds.length > 0 && err && typeof err === 'object'
                && 'code' in err && err.code === 'PGRST204'
                && 'message' in err && typeof err.message === 'string' && err.message.includes('tagged_people');
            setPostError(tagColumnMissing
                ? 'People tags are temporarily unavailable. Remove the tags to share now, or try again later.'
                : 'Could not share your post. Please try again.');
        } finally {
            setIsLoading(false);
            setUploadProgress(0);
        }
    };

    return {
        caption,
        setCaption,
        image,
        setImage: selectImage,
        postError,
        location,
        setLocation,
        pickImage,
        takePhoto,
        handleSave,
        isLoading,
        uploadProgress,
        isSuccess,
        setIsSuccess,
        canPublish,
        myGyms,
        selectedGymId,
        setSelectedGymId
    };
}
