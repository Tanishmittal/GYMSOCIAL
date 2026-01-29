import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

interface Message {
    id: string;
    text: string;
    senderId: string;
    time: string;
}

const MOCK_MESSAGES: Message[] = [
    { id: '1', text: 'Hey Marcus! Saw you at the gym today. That bench set was insane! 🔥', senderId: 'sarah', time: '10:30 AM' },
    { id: '2', text: 'Thanks Sarah! Felt good today. Going for a new PR next week.', senderId: 'me', time: '10:35 AM' },
    { id: '3', text: 'Definitely down for legs tomorrow! 🦵', senderId: 'sarah', time: '10:36 AM' },
    { id: '4', text: 'Sweet! What time are you thinking? I\'ll be there around 5pm.', senderId: 'me', time: '10:40 AM' },
];

export function useChatDetailPage() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [message, setMessage] = useState('');

    // In a real app, fetch user data based on params.id
    const recipient = {
        name: 'Sarah Wilson',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
        isOnline: true
    };

    const handleSend = () => {
        if (!message.trim()) return;
        // In a real app, send message here
        setMessage('');
    };

    return {
        recipient,
        messages: MOCK_MESSAGES,
        message,
        setMessage,
        handleSend,
        handleBack: () => router.back(),
    };
}
