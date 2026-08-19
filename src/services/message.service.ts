import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

export interface ChatMessage {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    is_read: boolean;
    created_at: string;
}

export interface ConversationSummary {
    id: string;
    user: {
        id: string;
        name: string;
        avatar: string;
        username: string;
        isOnline?: boolean;
    };
    lastMessage: string;
    timestamp: string;
    time?: string;
    unreadCount: number;
}

export type ConversationItem = ConversationSummary;

export const MessageService = {
    async getConversations(userId?: string, limitMessages = 200) {
        try {
            let activeUserId = userId;
            if (!activeUserId) {
                const { data: auth } = await supabase.auth.getUser();
                activeUserId = auth.user?.id;
            }
            if (!activeUserId) return { data: [], error: null };

            const { data, error } = await supabase
                .from('messages')
                .select(`
                    id,
                    sender_id,
                    receiver_id,
                    content,
                    is_read,
                    created_at,
                    sender:profiles!sender_id(id, full_name, username, avatar_url),
                    receiver:profiles!receiver_id(id, full_name, username, avatar_url)
                `)
                .or(`sender_id.eq.${activeUserId},receiver_id.eq.${activeUserId}`)
                .order('created_at', { ascending: false })
                .limit(limitMessages);

            if (error) return { data: [], error };

            const conversationsMap = new Map<string, ConversationSummary>();

            (data || []).forEach((msg: any) => {
                const isSender = msg.sender_id === activeUserId;
                const partner = isSender ? msg.receiver : msg.sender;
                if (!partner?.id) return;

                if (!conversationsMap.has(partner.id)) {
                    conversationsMap.set(partner.id, {
                        id: partner.id,
                        user: {
                            id: partner.id,
                            name: partner.full_name || partner.username || 'User',
                            avatar: partner.avatar_url || '',
                            username: partner.username || '',
                            isOnline: false,
                        },
                        lastMessage: msg.content,
                        timestamp: msg.created_at,
                        time: formatTimeAgo(msg.created_at, { short: true }),
                        unreadCount: (!isSender && !msg.is_read) ? 1 : 0,
                    });
                } else if (!isSender && !msg.is_read) {
                    const existing = conversationsMap.get(partner.id)!;
                    existing.unreadCount += 1;
                }
            });

            return { data: Array.from(conversationsMap.values()), error: null };
        } catch (err: any) {
            return { data: [], error: err };
        }
    },

    async listConversations(limitMessages = 200) {
        return this.getConversations(undefined, limitMessages);
    },

    async getMessages(userId: string, partnerId: string) {
        try {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .or(`and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`)
                .order('created_at', { ascending: true });

            if (error) return { data: [], error };

            // Mark unread messages as read
            await supabase
                .from('messages')
                .update({ is_read: true })
                .eq('sender_id', partnerId)
                .eq('receiver_id', userId)
                .eq('is_read', false);

            return { data: (data || []) as ChatMessage[], error: null };
        } catch (err: any) {
            return { data: [], error: err };
        }
    },

    async sendMessage(senderId: string, receiverId: string, content: string) {
        const trimmedContent = content?.trim();
        if (!trimmedContent) {
            return { data: null, error: new Error('Message content cannot be empty') };
        }

        try {
            const { data, error } = await supabase
                .from('messages')
                .insert({
                    sender_id: senderId,
                    receiver_id: receiverId,
                    content: trimmedContent,
                    is_read: false,
                })
                .select()
                .single();

            return { data: data as ChatMessage | null, error };
        } catch (err: any) {
            return { data: null, error: err };
        }
    },

    subscribeToMessages(userId: string, onNewMessage: (msg: ChatMessage) => void) {
        const channel = supabase
            .channel(`public:messages:${userId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${userId}`,
                },
                (payload) => {
                    onNewMessage(payload.new as ChatMessage);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }
};
