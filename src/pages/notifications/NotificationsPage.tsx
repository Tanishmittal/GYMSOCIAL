import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { Avatar } from '@/elements/avatar';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { MediaImage } from '@/elements/media-image';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { NotificationsService } from '@/services/notifications.service';
import { ScreenHeader } from '@/widgets/headers';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { useNotificationsPage } from './useNotificationsPage';

type NotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';
type FilterTab = 'all' | 'unread' | 'social' | 'system';

export function NotificationsPage() {
    const router = useRouter();
    const isDark = useColorScheme() === 'dark';
    const {
        user,
        authLoading,
        loading,
        error,
        items,
        retryLoad,
    } = useNotificationsPage();

    const [activeTab, setActiveTab] = useState<FilterTab>('all');

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFill,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    const unreadCount = useMemo(() => items.filter((i) => i.isUnread).length, [items]);

    const filteredItems = useMemo(() => {
        switch (activeTab) {
            case 'unread':
                return items.filter((i) => i.isUnread);
            case 'social':
                return items.filter((i) => i.type === 'like' || i.type === 'comment' || i.type === 'follow');
            case 'system':
                return items.filter((i) => i.type === 'booking' || i.type === 'system');
            default:
                return items;
        }
    }, [items, activeTab]);

    const handleTabSelect = (tab: FilterTab) => {
        if (tab !== activeTab && Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        setActiveTab(tab);
    };

    const handleNotificationPress = async (item: any) => {
        if (item.isUnread) {
            void NotificationsService.markAsRead(item.id).then(() => retryLoad()).catch(() => undefined);
        }

        if (item.data?.type === 'gym_post' && item.data.postId) {
            router.push({ pathname: '/post/[id]', params: { id: item.data.postId } });
            return;
        }
        if ((item.data?.type === 'gym_event' || item.data?.type === 'event_update') && item.data.eventId && !item.data.cancelled) {
            router.push({ pathname: '/event/[id]', params: { id: item.data.eventId } });
            return;
        }

        if (item.data?.gymId) {
            const params = GYM_SUBSCRIPTIONS_ENABLED && item.data.type === 'gym_join_request'
                ? { id: item.data.gymId, section: 'memberships' }
                : { id: item.data.gymId };
            router.push({ pathname: '/gym/[id]' as any, params });
            return;
        }

        switch (item.type) {
            case 'like':
            case 'comment':
                if (item.data?.postId) {
                    router.push({ pathname: '/post/[id]', params: { id: item.data.postId, ...(item.data.type === 'comment_reply' && item.data.commentId ? { commentId: item.data.commentId } : {}) } });
                } else {
                    router.push('/(tabs)');
                }
                break;
            case 'follow':
                if (item.actor?.id) {
                    router.push({ pathname: '/user/[id]', params: { id: item.actor.id } });
                } else {
                    router.push('/(tabs)/profile');
                }
                break;
            case 'booking':
                router.push('/my-gyms');
                break;
            default:
                router.push('/(tabs)');
                break;
        }
    };

    const handleMarkAllRead = async () => {
        if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
        await NotificationsService.markAllAsRead();
        retryLoad();
    };

    const getIcon = (type: NotificationType) => {
        switch (type) {
            case 'like':
                return { name: 'heart.fill', color: '#FF3B30' };
            case 'comment':
                return { name: 'bubble.left.fill', color: '#0A84FF' };
            case 'follow':
                return { name: 'person.badge.plus.fill', color: '#30D158' };
            case 'booking':
                return { name: 'calendar.fill', color: '#32D74B' };
            case 'system':
                return { name: 'trophy.fill', color: '#FF9F0A' };
            default:
                return { name: 'bell.fill', color: primaryColor };
        }
    };

    const tabs: { id: FilterTab; label: string; badge?: number }[] = [
        { id: 'all', label: 'All', badge: items.length },
        { id: 'unread', label: 'Unread', badge: unreadCount },
        { id: 'social', label: 'Social' },
        { id: 'system', label: 'System' },
    ];

    const renderContent = () => {
        if (authLoading || loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={accentColor} />
                    <ThemedText style={[styles.loadingText, { color: secondaryText }]}>
                        Loading notifications...
                    </ThemedText>
                </View>
            );
        }

        if (!user) {
            return (
                <EmptyState
                    title="Sign in to see notifications"
                    description="Likes, comments, follows, and gym updates will appear here."
                />
            );
        }

        if (error) {
            return (
                <EmptyState
                    title="Failed to load notifications"
                    description={error}
                    actionLabel="Retry"
                    onActionPress={retryLoad}
                />
            );
        }

        if (filteredItems.length === 0) {
            const emptyMessages: Record<FilterTab, { title: string; description: string }> = {
                all: {

                    title: 'No notifications yet',
                    description: 'When someone likes, comments, or follows you, you’ll see it here.',
                },
                unread: {
                    title: 'All caught up!',
                    description: 'You have no unread notifications right now.',
                },
                social: {
                    title: 'No social updates',
                    description: 'Engagements and connections with fellow athletes will show up here.',
                },
                system: {
                    title: 'No system updates',
                    description: 'Gym announcements, events, and system messages will appear here.',
                },
            };

            return (
                <View style={{ paddingTop: 40, paddingHorizontal: 16 }}>
                    <EmptyState
                        title={emptyMessages[activeTab].title}
                        description={emptyMessages[activeTab].description}
                        actionLabel={activeTab !== 'all' ? 'View All' : undefined}
                        onActionPress={activeTab !== 'all' ? () => handleTabSelect('all') : undefined}
                    />
                </View>
            );
        }

        return (
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={retryLoad}
                        tintColor={accentColor}
                        colors={[accentColor]}
                    />
                }
            >
                <View style={styles.listContainer}>
                    {filteredItems.map((item) => {
                        const icon = (item.data?.type === 'gym_event' || item.data?.type === 'event_update') ? { name: 'calendar.fill', color: primaryColor }
                            : item.data?.type === 'gym_post' ? { name: 'building.2.fill', color: primaryColor }
                            : getIcon(item.type as NotificationType);
                        const isItemUnread = item.isUnread;
                        const hasActor = Boolean(item.actor?.name || item.actor?.avatar);
                        const rowBg = isItemUnread
                            ? (isDark ? '#18181B' : '#F5F5F7')
                            : (isDark ? '#000000' : '#FFFFFF');

                        return (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={0.7}
                                style={[
                                    styles.notificationRow,
                                    { backgroundColor: rowBg },
                                ]}
                                onPress={() => handleNotificationPress(item)}
                            >
                                {/* Avatar (with initials fallback) or standalone icon for system items */}
                                <View style={styles.avatarWrapper}>
                                    {hasActor ? (
                                        <>
                                            <Avatar
                                                uri={item.actor?.avatar}
                                                name={item.actor?.name}
                                                size={44}
                                                showBorder
                                                borderColor={isDark ? '#262626' : '#EFEFEF'}
                                            />
                                            <View
                                                style={[
                                                    styles.floatingTypeBadge,
                                                    {
                                                        backgroundColor: icon.color,
                                                        borderColor: rowBg,
                                                    },
                                                ]}
                                            >
                                                <IconSymbol name={icon.name as any} size={9} color="#FFFFFF" />
                                            </View>
                                        </>
                                    ) : (
                                        <View
                                            style={[
                                                styles.fallbackAvatar,
                                                { backgroundColor: icon.color + '1A' },
                                            ]}
                                        >
                                            <IconSymbol
                                                name={icon.name as any}
                                                size={20}
                                                color={icon.color}
                                            />
                                        </View>
                                    )}
                                </View>

                                {/* Text Info + Inline Timestamp */}
                                <View style={styles.infoWrapper}>
                                    <ThemedText style={styles.contentText} numberOfLines={3}>
                                        {item.actor?.name && (
                                            <ThemedText style={[styles.actorName, { color: textColor }]}>
                                                {item.actor.name}{' '}
                                            </ThemedText>
                                        )}
                                        <ThemedText style={[styles.messageText, { color: textColor }]}>
                                            {item.content}
                                        </ThemedText>
                                    </ThemedText>
                                    {!!item.time && <ThemedText style={[styles.timeText, { color: secondaryText }]}>{item.time}</ThemedText>}
                                </View>

                                {/* Right Media Preview */}
                                {item.postImage ? (
                                    <MediaImage
                                        thumbnail
                                        source={{ uri: item.postImage }}
                                        style={[styles.postThumbnail, { borderColor: isDark ? '#262626' : '#ECECEC' }]}
                                    />
                                ) : null}
                                {isItemUnread && <View style={[styles.unreadDot, { backgroundColor: primaryColor }]} />}

                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        );
    };

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
            <ThemedView style={styles.container}>
                <ScreenHeader
                    title="Notifications"
                    leftAction="back"
                    rightActions={
                        unreadCount > 0
                            ? [
                                  {
                                      label: 'Mark read',
                                      onPress: handleMarkAllRead,
                                      kind: 'secondary',
                                      accessibilityLabel: 'Mark all notifications as read',
                                  },
                              ]
                            : []
                    }
                />

                {/* Clean Underline Filter Tabs */}
                {user && (
                    <View style={[styles.filterSection, { borderBottomColor: borderColor }]}>
                        <View style={styles.filterRow}>
                            {tabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <Pressable
                                        key={tab.id}
                                        onPress={() => handleTabSelect(tab.id)}
                                        accessibilityRole="tab"
                                        accessibilityState={{ selected: isActive }}
                                        style={[styles.tabItem, { backgroundColor: isActive ? (isDark ? '#29292D' : '#EAEAEF') : 'transparent' }]}
                                    >
                                        <View style={styles.tabLabelRow}>
                                            <ThemedText
                                                style={[
                                                    styles.tabText,
                                                    {
                                                        color: isActive ? textColor : secondaryText,
                                                        fontWeight: isActive ? '700' : '500',
                                                    },
                                                ]}
                                            >
                                                {tab.label}
                                            </ThemedText>
                                            {tab.id === 'unread' && tab.badge !== undefined && tab.badge > 0 && (
                                                <View
                                                    style={[
                                                        styles.tabCountBadge,
                                                        {
                                                            backgroundColor: isActive
                                                                ? (isDark ? '#FFFFFF' : '#000000')
                                                                : (isDark ? '#2C2C2E' : '#E5E5EA'),
                                                        },
                                                    ]}
                                                >
                                                    <ThemedText
                                                        style={[
                                                            styles.tabCountText,
                                                            {
                                                                color: isActive
                                                                    ? (isDark ? '#000000' : '#FFFFFF')
                                                                    : secondaryText,
                                                            },
                                                        ]}
                                                    >
                                                        {tab.badge}
                                                    </ThemedText>
                                                </View>
                                            )}
                                        </View>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                )}

                {renderContent()}
            </ThemedView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    filterSection: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    filterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 36,
        borderRadius: 18,
        position: 'relative',
    },
    tabLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    tabText: {
        fontSize: 13.5,
        letterSpacing: -0.1,
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        left: 14,
        right: 14,
        height: 2,
        borderRadius: 1,
    },
    tabCountBadge: {
        paddingHorizontal: 5.5,
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabCountText: {
        fontSize: 10.5,
        fontWeight: '700',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: 20,
    },
    loadingText: {
        fontSize: 13,
        fontWeight: '600',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    listContainer: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    notificationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginHorizontal: 16,
        marginVertical: 2,
        borderRadius: 16,
        minHeight: 64,
        position: 'relative',
    },
    unreadDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginLeft: 8,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 12,
    },
    fallbackAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    floatingTypeBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
    },
    infoWrapper: {
        flex: 1,
        marginRight: 12,
    },
    contentText: {
        fontSize: 15,
        lineHeight: 21,
    },
    actorName: {
        fontWeight: '700',
        letterSpacing: -0.1,
    },
    messageText: {
        fontWeight: '400',
    },
    timeText: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 3,
    },
    postThumbnail: {
        width: 44,
        height: 44,
        borderRadius: 8,
        borderWidth: StyleSheet.hairlineWidth,
    },
    rowDivider: {
        position: 'absolute',
        bottom: 0,
        left: 74,
        right: 16,
        height: StyleSheet.hairlineWidth,
    },
});

