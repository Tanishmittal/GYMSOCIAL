import { SocialService } from '@/services/social.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export function useAddStoryPage() {
    const router = useRouter();
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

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
            allowsEditing: true,
            aspect: [9, 16],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "Camera access is required to take photos.");
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [9, 16],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const handleSubmit = async () => {
        if (!imageUri) {
            Alert.alert("Error", "Please select or take a photo for your story");
            return;
        }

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

            Alert.alert("Success", "Story shared!", [
                { text: "OK", onPress: safelyBack }
            ]);
        } catch (err: any) {
            console.error('Error sharing story:', err);
            Alert.alert("Error", err.message || "Failed to share story");
        } finally {
            setIsLoading(false);
        }
    };

    return {
        imageUri,
        setImageUri,
        pickImage,
        takePhoto,
        handleSubmit,
        isLoading
    };
}
