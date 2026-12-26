import { ChatMessage, MessageService } from '@/services/message.service';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

export function useChatComposer(sender: string | undefined, partner: string | null | undefined, loading: boolean,
    append: (message: ChatMessage) => void, initialDraft = '') {
    const [message, setMessage] = useState(initialDraft);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const pending = useRef(false);
    const conversation = sender + ':' + partner;
    const [previous, setPrevious] = useState(conversation);
    if (previous !== conversation) {
        setPrevious(conversation);
        setMessage(initialDraft);
        setSelectedImage(null);
        setIsUploading(false);
    }
    const request = useRef(0);
    useEffect(() => () => { request.current++; pending.current = false; }, [conversation]);

    const send = async (reaction?: string) => {
        if (loading || !sender || !partner || pending.current) return;
        if (reaction !== undefined && (typeof reaction !== 'string' || !reaction.trim())) return;
        const text = reaction ?? message.trim();
        const image = reaction ? null : selectedImage;
        if (!text && !image) return;
        pending.current = true;
        const id = ++request.current;
        setIsUploading(true);
        try {
            const { data, error } = await MessageService.sendChat(sender, partner, text, image);
            if (id !== request.current) return;
            if (error || !data) throw error;
            append(data);
            if (!reaction) {
                setMessage('');
                setSelectedImage(null);
            }
        } catch (error) {
            if (id !== request.current) return;
            if (error && typeof error === 'object' && 'code' in error && error.code === '42501') {
                Alert.alert('Message not sent', 'Messaging is unavailable for this conversation.');
            } else {
                Alert.alert('Send not confirmed', 'Check your connection and try again.');
            }
        } finally {
            if (id === request.current) {
                pending.current = false;
                setIsUploading(false);
            }
        }
    };

    return {
        message, setMessage, selectedImage, setSelectedImage, isUploading,
        handleSend: () => send(),
        sendQuickReaction: (reaction: string) => send(reaction),
    };
}
