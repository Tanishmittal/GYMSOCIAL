import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

export type AppNotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';

export type AppNotification = {
  id: string;
  type: AppNotificationType;
  content: string;
  time: string;
  isUnread: boolean;
  data?: Record<string, any>;
  actor?: { id?: string; name: string; avatar: string };
  postImage?: string;
};

// Apply before pagination and counting. Preserve ordinary notifications with no subtype.
const visibleTypes = GYM_SUBSCRIPTIONS_ENABLED
  ? 'type.neq.message'
  : 'data->>type.is.null,data->>type.not.in.(gym_join_request,gym_join_approved,gym_join_declined,gym_membership_removed)';

export const NotificationsService = {
  async listForCurrentUser(limit = 50) {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) return { data: [] as AppNotification[], error: null };

    const { data, error } = await supabase
      .from('notifications')
      .select('id, type, message, is_read, created_at, data')
      .eq('user_id', userId)
      .neq('type', 'message')
      .or(visibleTypes)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return { error };

    const notifications: AppNotification[] = (data ?? []).map((n: any) => ({
      id: n.id,
      type: (n.type as AppNotificationType) || 'system',
      content: n.message || '',
      time: formatTimeAgo(n.created_at),
      isUnread: !n.is_read,
      data: n.data || undefined,
      actor: n.data?.senderAvatar || n.data?.senderName ? {
        id: n.data?.senderId,
        name: n.data?.senderName || '',
        avatar: n.data?.senderAvatar || '',
      } : (n.data?.actor ? n.data.actor : undefined),
      postImage: n.data?.postImage ?? undefined,
    }));

    return { data: notifications, error: null };
  },

  async createNotification(payload: {
    userId: string;
    type: AppNotificationType;
    message: string;
    data?: Record<string, any>;
  }) {
    if (!payload.userId) {
      console.warn('[NotificationsService] Recipient userId required');
      return { error: new Error('Recipient userId required') };
    }

    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: payload.userId,
        type: payload.type,
        message: payload.message,
        data: payload.data || null,
        is_read: false,
      })
      .select()
      .single();

    if (error) {
      console.error('[NotificationsService] Failed to insert notification:', error);
    } else {
      console.log('[NotificationsService] Notification inserted successfully for user:', payload.userId);
    }

    return { data, error };
  },

  async getUnreadCount() {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError) return { count: 0, error: authError };
    const userId = auth.user?.id;
    if (!userId) return { count: 0, error: null };

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .neq('type', 'message')
      .or(visibleTypes)
      .eq('is_read', false);

    if (error) return { count: 0, error };
    return { count: count ?? 0, error: null };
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
      .neq('type', 'message')
      .or(visibleTypes)
      .eq('is_read', false);

    return { error };
  },

  async subscribeToNotifications(userId: string, onChange: () => void) {
    const channel = supabase
      .channel(`notifications-realtime-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => onChange()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
};
