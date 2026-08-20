import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

export type AppNotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';

export type AppNotification = {
  id: string;
  type: AppNotificationType;
  content: string;
  time: string;
  isUnread: boolean;
  // Optional future expansion:
  actor?: { name: string; avatar: string };
  postImage?: string;
};

export const NotificationsService = {
  async listForCurrentUser(limit = 50) {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) return { data: [] as AppNotification[], error: null };

    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, message, is_read, created_at, data')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return { error };

    const notifications: AppNotification[] = (data ?? []).map((n: any) => ({
      id: n.id,
      type: (n.type as AppNotificationType) || 'system',
      content: n.message || '',
      time: formatTimeAgo(n.created_at),
      isUnread: !n.is_read,
      // If you later store actor info in notifications.data, map it here.
      actor: undefined,
      postImage: n.data?.postImage ?? undefined,
    }));

    return { data: notifications, error: null };
  },

  async markAsRead(notificationId: string) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);
    return { error };
  },

  async markAllAsRead() {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) return { error: null };

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    return { error };
  },

  async subscribeToNotifications(userId: string, onNew: () => void) {
    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => onNew()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};

