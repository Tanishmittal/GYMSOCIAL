import { useAuth } from '@/services/auth-context';
import { ChatMessage, MessageService } from '@/services/message.service';
import { ProfileService } from '@/services/profile.service';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';

export function useChatDetailPage() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const partnerId = (params.id || params.userId) as string;
    const { user } = useAuth();

    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [recipient, setRecipient] = useState({
        name: 'User',
        avatar: '',
        isOnline: false
    });
    const [loading, setLoading] = useState(true);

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
                }
            });
            return () => {
                unsubscribe();
            };
        }
    }, [partnerId, user?.id]);

    const handleSend = async () => {
        if (!message.trim() || !user?.id || !partnerId) return;
        const text = message.trim();
        setMessage('');

        const optimisticMsg: ChatMessage = {
            id: Date.now().toString(),
            sender_id: user.id,
            receiver_id: partnerId,
            content: text,
            is_read: false,
            created_at: new Date().toISOString()
        };

        setMessages((prev) => [...prev, optimisticMsg]);
        await MessageService.sendMessage(user.id, partnerId, text);
    };

    return {
        recipient,
        messages,
        message,
        setMessage,
        handleSend,
        loading,
        userId: user?.id,
        handleBack: () => router.back(),
    };
}
