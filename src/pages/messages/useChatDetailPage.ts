import { useAuth } from '@/services/auth-context';
import { useConversation } from '@/hooks/use-conversation';
import { ProfileService } from '@/services/profile.service';
import { useChatComposer } from '@/hooks/use-chat-composer';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export function useChatDetailPage() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const routeId = params.id || params.userId;
    const partnerId = (Array.isArray(routeId) ? routeId[0] : routeId)?.trim() || '';
    const { user } = useAuth();

    const { messages, loading, failed, history, append } = useConversation(user?.id, partnerId);
    const { message, setMessage, selectedImage, setSelectedImage, isUploading, handleSend, sendQuickReaction } =
        useChatComposer(user?.id, partnerId, loading, append,
            typeof params.enquiry === 'string' ? params.enquiry.slice(0, 500) : '');
    const [recipient, setRecipient] = useState({
        id: partnerId,
        name: 'User',
        avatar: '',
    });
    const [viewerImage, setViewerImage] = useState<string | null>(null);
    const [isAttachMenuOpen, setAttachMenuOpen] = useState(false);
    const [previous, setPrevious] = useState({ partnerId, userId: user?.id });
    if (previous.partnerId !== partnerId || previous.userId !== user?.id) {
        setPrevious({ partnerId, userId: user?.id });
        setRecipient({ id: partnerId, name: 'User', avatar: '' });
        setViewerImage(null);
        setAttachMenuOpen(false);
    }

    // Fetch recipient profile & messages
    useEffect(() => {
        if (!partnerId) return;

        let active = true;
        const loadChatData = async () => {
            // Fetch recipient details
            const profileRes = await ProfileService.getProfile(partnerId);
            if (!active) return;
            if (profileRes.data) {
                const p = profileRes.data as any;
                setRecipient({
                    id: partnerId,
                    name: p.name || p.fullName || p.username || 'User',
                    avatar: p.avatar || p.avatarUrl || '',
                });
            }

        };
        void loadChatData().catch(() => {
            if (active) Alert.alert('Could not load profile', 'Please try again.');
        });
        return () => { active = false; };
    }, [partnerId, user?.id]);

    const pickImageFromLibrary = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]?.uri) {
                setSelectedImage(result.assets[0].uri);
            }
        } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not open image library');
        }
    };

    const takePhotoWithCamera = async () => {
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Camera access is needed to take a photo.');
                return;
            }

            const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]?.uri) {
                setSelectedImage(result.assets[0].uri);
            }
        } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not access camera');
        }
    };

    const handleAttachPress = () => {
        setAttachMenuOpen(true);
    };

    const clearSelectedImage = () => {
        setSelectedImage(null);
    };

    return {
        partnerId,
        recipient,
        messages,
        message,
        setMessage,
        selectedImage,
        clearSelectedImage,
        isUploading,
        isAttachMenuOpen,
        setAttachMenuOpen,
        handleAttachPress,
        pickImageFromLibrary,
        takePhotoWithCamera,
        handleSend,
        sendQuickReaction,
        navigateToProfile: () => {
            if (partnerId) {
                router.push(`/user/${partnerId}`);
            }
        },
        loading, failed, history,
        userId: user?.id,
        viewerImage,
        setViewerImage,
        handleBack: () => router.back(),
    };
}

