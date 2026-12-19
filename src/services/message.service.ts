import { formatTimeAgo } from '@/utils/date';
import { StorageService } from './storage.service';
import { supabase } from './client';

export interface ChatMessage {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    media_url?: string | null;
    media_type?: 'image' | 'video' | 'story_reply' | null;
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

export function parseMessageMedia(msg: Partial<ChatMessage> & { content?: string; media_url?: string | null; media_type?: string | null }) {
    let imageUrl = msg.media_url || null;
    let text = (msg.content || '').trim();
    let isStoryReply = msg.media_type === 'story_reply';

    if (!imageUrl && text) {
        const urlMatch = text.match(/(https?:\/\/[^\s]+|data:image\/[^\s]+|file:\/\/[^\s]+)/i);
        if (urlMatch) {
            const potentialUrl = urlMatch[0];
            const isImageExtension = /\.(jpeg|jpg|gif|png|webp|bmp|svg)(\?.*)?$/i.test(potentialUrl);
            const isStorageOrMedia = potentialUrl.includes('/storage/v1/object/public/') || potentialUrl.includes('chat_media') || potentialUrl.includes('/stories/') || potentialUrl.startsWith('data:image/');

            if (isImageExtension || isStorageOrMedia) {
                imageUrl = potentialUrl;
                text = text.replace(potentialUrl, '').trim();
            }
        }
    }

    if (imageUrl && (imageUrl.includes('/stories/') || msg.media_type === 'story_reply')) {
        isStoryReply = true;
    }

    if (text === '[image]' || text === '[story_reply]' || text === imageUrl) {
        text = '';
    }

    return {
        imageUrl,
        text,
        isStoryReply,
        hasImage: !!imageUrl,
        hasText: !!text,
    };
}

function formatConversationPreview(msg: any): string {
    const { imageUrl, text, isStoryReply } = parseMessageMedia(msg);
    if (isStoryReply) {
        return text ? `📖 Replied to story: ${text}` : '📖 Story Reply';
    }
    if (imageUrl) {
        return text ? `📷 ${text}` : '📷 Photo';
    }
    return text || msg.content || '';
}

// Only persist object keys. Resolve private attachments for the current session.
async function resolveMedia(messages: ChatMessage[]) {
    const paths = messages.flatMap(m => m.media_url?.startsWith('chat-media/') ? [m.media_url.slice(11)] : []);
    if (!paths.length) return messages;
    const { data } = await supabase.storage.from('chat-media').createSignedUrls(paths, 3600)
        .catch(() => ({ data: null }));
    const urls = new Map(data?.map(item => [item.path, item.signedUrl]));
    return messages.map(m => {
        if (!m.media_url?.startsWith('chat-media/')) return m;
        const url = urls.get(m.media_url.slice(11));
        const caption = m.content === '[image]' ? '' : m.content;
        return { ...m, media_url: url ?? null, content: url ? caption : (caption + ' [Photo unavailable]').trim() };
    });
}

// Older deployments have no chat_inbox RPC. Page through rows until the migration lands.
async function legacyInbox() {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (!user) return { data: [], error: authError };
    const byPartner = new Map<string, ConversationSummary>();
    for (let start = 0; ; start += 200) {
        const { data, error } = await supabase.from('messages')
            .select('sender_id,receiver_id,content,media_url,media_type,is_read,created_at,sender:profiles!sender_id(id,full_name,username,avatar_url),receiver:profiles!receiver_id(id,full_name,username,avatar_url)')
            .or('sender_id.eq.' + user.id + ',receiver_id.eq.' + user.id)
            .order('created_at', { ascending: false }).order('id')
            .range(start, start + 199);
        if (error) return { data: [], error };
        for (const row of data ?? []) {
            const incoming = row.receiver_id === user.id;
            const profile = incoming ? row.sender : row.receiver;
            const partner = Array.isArray(profile) ? profile[0] : profile;
            if (!partner?.id) continue;
            const summary = byPartner.get(partner.id) ?? {
                id: partner.id,
                user: { id: partner.id, name: partner.full_name || partner.username || 'User',
                    avatar: partner.avatar_url || '', username: partner.username || '' },
                lastMessage: formatConversationPreview(row),
                timestamp: row.created_at,
                time: formatTimeAgo(row.created_at, { short: true }),
                unreadCount: 0,
            };
            if (incoming && !row.is_read) summary.unreadCount++;
            byPartner.set(partner.id, summary);
        }
        if (!data || data.length < 200) break;
    }
    return { data: Array.from(byPartner.values()), error: null };
}

export const MessageService = {
    async listConversations() {
        const conversations: ConversationSummary[] = [];
        const pageSize = 200;
        try {
            for (let start = 0; ; start += pageSize) {
                const { data, error } = await supabase.rpc('chat_inbox')
                    .order('created_at', { ascending: false }).order('partner_id')
                    .range(start, start + pageSize - 1);
                if (error?.code === 'PGRST202') return await legacyInbox();
                if (error) return { data: [], error };
                for (const row of data ?? []) {
                    conversations.push({
                        id: row.partner_id,
                        user: {
                            id: row.partner_id,
                            name: row.full_name || row.username || 'User',
                            avatar: row.avatar_url || '',
                            username: row.username || '',
                        },
                        lastMessage: formatConversationPreview(row),
                        timestamp: row.created_at,
                        time: formatTimeAgo(row.created_at, { short: true }),
                        unreadCount: Number(row.unread_count),
                    });
                }
                if (!data || data.length < pageSize) break;
            }
            return { data: conversations, error: null };
        } catch (error) {
            return { data: [], error };
        }
    },

    async getMessages(userId: string, partnerId: string, before?: ChatMessage) {
        try {
            const pageSize = 40;
            let query = supabase.from('messages').select('*')
                .or(`and(sender_id.eq.${userId},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${userId})`);
            if (before) {
                query = query.or(`created_at.lt.${before.created_at},and(created_at.eq.${before.created_at},id.lt.${before.id})`);
            }
            const { data, error } = await query.order('created_at', { ascending: false })
                .order('id', { ascending: false }).limit(pageSize + 1);
            if (error) throw error;
            const rows = data ?? [];
            return {
                data: await resolveMedia(rows.slice(0, pageSize).reverse()),
                hasMore: rows.length > pageSize,
                error: null,
            };
        } catch (error) {
            return { data: [], hasMore: false, error };
        }
    },

    async sendChat(sender: string, receiver: string, text: string, image: string | null) {
        let media: string | undefined;
        if (image) {
            const upload = await StorageService.uploadImage('chat-media', sender + '/' + receiver, image);
            if (upload.error || !upload.data?.startsWith(sender + '/' + receiver + '/')) {
                return { data: null, error: upload.error || new Error('Photo upload failed') };
            }
            media = 'chat-media/' + upload.data;
        }
        const result = await this.sendMessage(sender, receiver, text, media);
        if (result.error || !result.data || !image) return result;
        return { data: { ...result.data, media_url: image }, error: null };
    },

    async sendMessage(
        senderId: string,
        receiverId: string,
        content?: string,
        mediaUrl?: string,
        mediaType: 'image' | 'video' | 'story_reply' | null = null
    ) {
        const trimmedContent = content?.trim() || '';
        if (mediaUrl && !/^(https?:\/\/|chat-media\/)/i.test(mediaUrl)) {
            return { data: null, error: new Error('Expected an uploaded attachment') };
        }
        if (!trimmedContent && !mediaUrl) {
            return { data: null, error: new Error('Message content or media cannot be empty') };
        }

        try {
            const detectedMediaType = mediaType || (mediaUrl?.includes('/stories/') ? 'story_reply' : (mediaUrl ? 'image' : null));

            const insertPayload: any = {
                sender_id: senderId,
                receiver_id: receiverId,
                content: trimmedContent || (detectedMediaType === 'story_reply' ? '[story_reply]' : '[image]'),
                is_read: false,
            };

            if (mediaUrl) {
                insertPayload.media_url = mediaUrl;
                insertPayload.media_type = detectedMediaType || 'image';
            }

            const { data, error } = await supabase
                .from('messages')
                .insert(insertPayload)
                .select()
                .single();

            // Fallback if media_url column is not present in schema
            if (error && !mediaUrl?.startsWith('chat-media/') && (error.message?.includes('media_url') || error.message?.includes('column'))) {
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

    async acknowledgeMessages(userId: string, partnerId: string, messages: ChatMessage[]) {
        const ids = messages.filter(m => !m.is_read && m.sender_id === partnerId && m.receiver_id === userId).map(m => m.id);
        if (!ids.length) return { error: null };
        try {
            const { error } = await supabase
                .from('messages')
                .update({ is_read: true })
                .in('id', ids)
                .eq('sender_id', partnerId)
                .eq('receiver_id', userId)
                .eq('is_read', false);

            return { error };
        } catch (err: any) {
            return { error: err };
        }
    },

    subscribeToMessages(userId: string, onNewMessage: (msg: ChatMessage) => void) {
        let active = true;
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
                async (payload) => {
                    const [message] = await resolveMedia([payload.new as ChatMessage]);
                    if (active) onNewMessage(message);
                }
            )
            .subscribe();

        return () => {
            active = false;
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

