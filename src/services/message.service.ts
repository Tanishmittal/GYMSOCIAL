import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

export interface ChatMessage {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    media_url?: string | null;
    media_type?: 'image' | 'video' | null;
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

function isMediaUrl(str?: string): boolean {
    if (!str) return false;
    return str.startsWith('http://') || str.startsWith('https://') || str.startsWith('data:image/');
}

function formatConversationPreview(msg: any): string {
    const hasMedia = !!msg.media_url || isMediaUrl(msg.content);
    if (hasMedia) {
        if (msg.content && !isMediaUrl(msg.content) && msg.content !== '[image]') {
            return `📷 ${msg.content}`;
        }
        return '📷 Photo';
    }
    return msg.content || '';
}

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
                        lastMessage: formatConversationPreview(msg),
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

    async sendMessage(senderId: string, receiverId: string, content?: string, mediaUrl?: string) {
        const trimmedContent = content?.trim() || '';
        if (!trimmedContent && !mediaUrl) {
            return { data: null, error: new Error('Message content or media cannot be empty') };
        }

        try {
            const insertPayload: any = {
                sender_id: senderId,
                receiver_id: receiverId,
                content: trimmedContent || mediaUrl || '[image]',
                is_read: false,
            };

            if (mediaUrl) {
                insertPayload.media_url = mediaUrl;
                insertPayload.media_type = 'image';
            }

            const { data, error } = await supabase
                .from('messages')
                .insert(insertPayload)
                .select()
                .single();

            // Fallback if media_url column is not present in schema
            if (error && (error.message?.includes('media_url') || error.message?.includes('column'))) {
                const fallbackPayload = {
                    sender_id: senderId,
                    receiver_id: receiverId,
                    content: mediaUrl ? (trimmedContent ? `${trimmedContent}\n${mediaUrl}` : mediaUrl) : trimmedContent,
                    is_read: false,
                };
                const fallbackRes = await supabase
                    .from('messages')
                    .insert(fallbackPayload)
                    .select()
                    .single();
                return { data: fallbackRes.data as ChatMessage | null, error: fallbackRes.error };
            }

            return { data: data as ChatMessage | null, error };
        } catch (err: any) {
            return { data: null, error: err };
        }
    },

    async getUnreadMessagesCount(userId?: string) {
        try {
            let activeUserId = userId;
            if (!activeUserId) {
                const { data: auth } = await supabase.auth.getUser();
                activeUserId = auth.user?.id;
            }
            if (!activeUserId) return { count: 0, error: null };

            const { count, error } = await supabase
                .from('messages')
                .select('*', { count: 'exact', head: true })
                .eq('receiver_id', activeUserId)
                .eq('is_read', false);

            if (error) return { count: 0, error };
            return { count: count ?? 0, error: null };
        } catch (err: any) {
            return { count: 0, error: err };
        }
    },

    async markConversationAsRead(userId: string, partnerId: string) {
        try {
            const { error } = await supabase
                .from('messages')
                .update({ is_read: true })
                .eq('sender_id', partnerId)
                .eq('receiver_id', userId)
                .eq('is_read', false);

            return { error };
        } catch (err: any) {
            return { error: err };
        }
    },

    subscribeToMessages(userId: string, onNewMessage: (msg: ChatMessage) => void) {
        const channel = supabase
            .channel(`public:messages:${userId}-${Date.now()}`)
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
    },

    subscribeToUnreadCount(userId: string, onChange: () => void) {
        const channel = supabase
            .channel(`public:messages-unread:${userId}-${Date.now()}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${userId}`,
                },
                () => {
                    onChange();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }
};

