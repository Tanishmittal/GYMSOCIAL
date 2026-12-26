import { SocialService } from '@/services/social.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export function useAddStoryPage() {
    const router = useRouter();
    const [photo, setPhoto] = useState<{ uri: string } | null>(null);
    const imageUri = photo?.uri ?? null;
    const [isLoading, setIsLoading] = useState(false);
    const [storyError, setStoryError] = useState('');

    const selectPhoto = (uri: string | null) => {
        setPhoto(uri ? { uri } : null);
        setStoryError('');
    };

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: false,
            quality: 0.8,
        });

        if (!result.canceled) {
            const { uri } = result.assets[0];
            selectPhoto(uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "Camera access is required to take photos.");
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: false,
            quality: 0.8,
        });

        if (!result.canceled) {
            const { uri } = result.assets[0];
            selectPhoto(uri);
        }
    };

    const handleSubmit = async () => {
        if (!imageUri) {
            setStoryError('Choose a photo before sharing your story.');
            return;
        }

        setStoryError('');
        setIsLoading(true);
        try {
            // 1. Upload the image to Supabase Storage
            const { data: publicUrl, error: uploadError } = await StorageService.uploadImage(
                'stories',
                'uploads',
                imageUri
            );

            if (uploadError) throw uploadError;
            if (!publicUrl) throw new Error("Failed to get public URL for the uploaded story");

            // 2. Create the story record with the public URL
            const { error } = await SocialService.createStory(publicUrl);
            if (error) throw error;

            safelyBack();
        } catch (err) {
            console.error('Error sharing story:', err);
            setStoryError('Could not share your story. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return {
        imageUri,
        setImageUri: selectPhoto,
        storyError,
        pickImage,
        takePhoto,
        handleSubmit,
        isLoading
    };
}
