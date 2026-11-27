import { useAuth } from '@/services/auth-context';
import { ChatMessage, MessageService } from '@/services/message.service';
import { ProfileService } from '@/services/profile.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

export function useChatDetailPage() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const partnerId = (params.id || params.userId) as string;
    const { user } = useAuth();

    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [recipient, setRecipient] = useState({
        id: partnerId,
        name: 'User',
        avatar: '',
        isOnline: false,
    });
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [viewerImage, setViewerImage] = useState<string | null>(null);

    // Fetch recipient profile & messages
    useEffect(() => {
        if (!partnerId) return;

        const loadChatData = async () => {
            setLoading(true);

            // Fetch recipient details
            const profileRes = await ProfileService.getProfile(partnerId);
            if (profileRes.data) {
                const p = profileRes.data as any;
                setRecipient({
                    id: partnerId,
                    name: p.name || p.fullName || p.username || 'User',
                    avatar: p.avatar || p.avatarUrl || '',
                    isOnline: true
                });
            }

            // Fetch messages if user is logged in
            if (user?.id) {
                const msgsRes = await MessageService.getMessages(user.id, partnerId);
                setMessages(msgsRes.data || []);
            }

            setLoading(false);
        };

        loadChatData();

        if (user?.id) {
            const unsubscribe = MessageService.subscribeToMessages(user.id, (newMsg) => {
                if (newMsg.sender_id === partnerId || newMsg.receiver_id === partnerId) {
                    setMessages((prev) => [...prev, newMsg]);
                    if (newMsg.sender_id === partnerId) {
                        MessageService.markConversationAsRead(user.id, partnerId);
                    }
                }
            });
            return () => {
                unsubscribe();
            };
        }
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

    const [isAttachMenuOpen, setAttachMenuOpen] = useState(false);

    const handleAttachPress = () => {
        setAttachMenuOpen(true);
    };

    const clearSelectedImage = () => {
        setSelectedImage(null);
    };

    const handleSend = async () => {
        if ((!message.trim() && !selectedImage) || !user?.id || !partnerId || isUploading) return;

        const text = message.trim();
        const localImg = selectedImage;

        setMessage('');
        setSelectedImage(null);

        const optimisticMsg: ChatMessage = {
            id: Date.now().toString(),
            sender_id: user.id,
            receiver_id: partnerId,
            content: text,
            media_url: localImg,
            media_type: localImg ? 'image' : null,
            is_read: false,
            created_at: new Date().toISOString()
        };

        setMessages((prev) => [...prev, optimisticMsg]);

        let uploadedUrl: string | undefined = undefined;

        if (localImg) {
            setIsUploading(true);
            try {
                const uploadRes = await StorageService.uploadImage('posts', 'chat_media', localImg);
                if (uploadRes.data) {
                    uploadedUrl = uploadRes.data;
                }
            } catch (err) {
                console.error('Error uploading chat image:', err);
            } finally {
                setIsUploading(false);
            }
        }

        await MessageService.sendMessage(user.id, partnerId, text, uploadedUrl || localImg || undefined);
    };

    const sendQuickReaction = async (reactionEmoji: string) => {
        if (!user?.id || !partnerId || isUploading) return;

        const optimisticMsg: ChatMessage = {
            id: Date.now().toString(),
            sender_id: user.id,
            receiver_id: partnerId,
            content: reactionEmoji,
            media_url: null,
            media_type: null,
            is_read: false,
            created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, optimisticMsg]);
        await MessageService.sendMessage(user.id, partnerId, reactionEmoji);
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
        loading,
        userId: user?.id,
        viewerImage,
        setViewerImage,
        handleBack: () => router.back(),
    };
}

