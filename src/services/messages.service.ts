import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

/**
 * Type for message row from Supabase
 */
interface MessageRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

/**
 * Type for profile row from Supabase
 */
interface ProfileRow {
  id: string;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
}

export type ConversationItem = {
  id: string;
  user: { name: string; avatar: string; isOnline: boolean };
  lastMessage: string;
  time: string;
  timestamp: number; // For proper sorting
  unreadCount: number;
};

export const MessagesService = {
  async listConversations(limitMessages = 200) {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) return { data: [] as ConversationItem[], error: null };

    const { data: messages, error } = await supabase
      .from('messages')
      .select('id, sender_id, receiver_id, content, is_read, created_at')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(limitMessages);

    if (error) return { error };

    const byOther = new Map<string, { last: MessageRow; unread: number }>();
    for (const m of messages ?? []) {
      const otherId = m.sender_id === userId ? m.receiver_id : m.sender_id;
      const entry = byOther.get(otherId);
      // Since messages are sorted desc, first time we see otherId is the latest message
      if (!entry) {
        byOther.set(otherId, { last: m, unread: 0 });
      }
      // Unread messages are those sent to current user and not read
      if (m.receiver_id === userId && !m.is_read) {
        const e = byOther.get(otherId);
        if (e) e.unread += 1;
      }
    }

    const otherIds = Array.from(byOther.keys());
    if (otherIds.length === 0) return { data: [], error: null };

    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url')
      .in('id', otherIds);

    if (profilesError) return { error: profilesError };

    const profileById = new Map<string, ProfileRow>((profiles ?? []).map((p) => [p.id, p as ProfileRow]));

    const conversations: ConversationItem[] = otherIds
      .map((otherId) => {
        const p = profileById.get(otherId);
        const last = byOther.get(otherId)!.last;
        const unreadCount = byOther.get(otherId)!.unread;
        const timestamp = new Date(last.created_at).getTime();
        return {
          id: otherId,
          user: {
            name: p?.full_name || p?.username || 'User',
            avatar: p?.avatar_url || '',
            isOnline: false, // no presence system yet
          },
          lastMessage: last.content || '',
          time: formatTimeAgo(last.created_at, { short: true }),
          timestamp,
          unreadCount,
        };
      })
      .sort((a, b) => b.timestamp - a.timestamp); // Sort by actual timestamp

    return { data: conversations, error: null };
  },
};

