import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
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
    Image,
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
    const cardBg = useThemeColor({}, 'card');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');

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
            await NotificationsService.markAsRead(item.id);
            retryLoad();
        }

        if (item.data?.gymId) {
            router.push({ pathname: '/gym/[id]' as any, params: { id: item.data.gymId } });
            return;
        }

        switch (item.type) {
            case 'like':
            case 'comment':
                if (item.data?.postId) {
                    router.push({ pathname: '/post/[id]', params: { id: item.data.postId } });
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
                    description: 'Gym bookings, challenge milestones, and system messages will appear here.',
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
                        const icon = getIcon(item.type as NotificationType);
                        const isItemUnread = item.isUnread;

                        return (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={0.85}
                                style={[
                                    styles.notificationCard,
                                    {
                                        backgroundColor: isItemUnread
                                            ? (isDark ? '#1A1A1E' : '#F5F8FF')
                                            : cardBg,
                                        borderColor: isItemUnread
                                            ? (isDark ? 'rgba(255, 94, 58, 0.35)' : 'rgba(255, 94, 58, 0.25)')
                                            : borderColor,
                                    },
                                ]}
                                onPress={() => handleNotificationPress(item)}
                            >
                                <View style={styles.cardInner}>
                                    {/* Avatar & Floating Type Badge */}
                                    <View style={styles.avatarWrapper}>
                                        {item.actor?.avatar ? (
                                            <Image
                                                source={{ uri: item.actor.avatar }}
                                                style={styles.avatarImage}
                                            />
                                        ) : (
                                            <View
                                                style={[
                                                    styles.fallbackAvatar,
                                                    { backgroundColor: icon.color + '18' },
                                                ]}
                                            >
                                                <IconSymbol
                                                    name={icon.name as any}
                                                    size={22}
                                                    color={icon.color}
                                                />
                                            </View>
                                        )}

                                        <View
                                            style={[
                                                styles.floatingTypeBadge,
                                                {
                                                    backgroundColor: icon.color,
                                                    borderColor: isItemUnread
                                                        ? (isDark ? '#1A1A1E' : '#F5F8FF')
                                                        : cardBg,
                                                },
                                            ]}
                                        >
                                            <IconSymbol name={icon.name as any} size={10} color="#FFFFFF" />
                                        </View>
                                    </View>

                                    {/* Text Info */}
                                    <View style={styles.infoWrapper}>
                                        <ThemedText style={styles.contentText} numberOfLines={3}>
                                            {item.actor?.name && (
                                                <ThemedText style={[styles.actorName, { color: textColor }]}>
                                                    {item.actor.name}{' '}
                                                </ThemedText>
                                            )}
                                            <ThemedText style={{ color: textColor }}>
                                                {item.content}
                                            </ThemedText>
                                        </ThemedText>

                                        <View style={styles.metaRow}>
                                            <ThemedText style={[styles.timeText, { color: secondaryText }]}>
                                                {item.time}
                                            </ThemedText>
                                        </View>
                                    </View>

                                    {/* Right Media Preview or Status */}
                                    <View style={styles.rightActionWrapper}>
                                        {item.postImage && (
                                            <Image
                                                source={{ uri: item.postImage }}
                                                style={[styles.postThumbnail, { borderColor }]}
                                            />
                                        )}

                                        {isItemUnread && (
                                            <View
                                                style={[
                                                    styles.unreadDot,
                                                    { backgroundColor: accentColor },
                                                ]}
                                            />
                                        )}
                                    </View>
                                </View>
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
                                      kind: 'primary',
                                  },
                              ]
                            : []
                    }
                />

                {/* Filter Capsule Tabs */}
                {user && (
                    <View style={styles.filterSection}>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.filterScroll}
                        >
                            {tabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <Pressable
                                        key={tab.id}
                                        onPress={() => handleTabSelect(tab.id)}
                                        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                                        style={[
                                            styles.tabPill,
                                            {
                                                backgroundColor: isActive ? primaryColor : badgeBg,
                                                borderColor: isActive ? primaryColor : borderColor,
                                            },
                                        ]}
                                    >
                                        <ThemedText
                                            style={[
                                                styles.tabText,
                                                {
                                                    color: isActive
                                                        ? (isDark ? '#000000' : '#FFFFFF')
                                                        : badgeText,
                                                    fontWeight: isActive ? '800' : '600',
                                                },
                                            ]}
                                        >
                                            {tab.label}
                                        </ThemedText>
                                        {tab.badge !== undefined && tab.badge > 0 && (
                                            <View
                                                style={[
                                                    styles.tabCountBadge,
                                                    {
                                                        backgroundColor: isActive
                                                            ? (isDark ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.3)')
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
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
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
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingVertical: 6,
    },
    filterScroll: {
        paddingHorizontal: 16,
        gap: 8,
        alignItems: 'center',
    },
    tabPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 18,
        borderWidth: 1,
        minHeight: 36,
    },
    tabText: {
        fontSize: 12.5,
        letterSpacing: 0.2,
    },
    tabCountBadge: {
        paddingHorizontal: 6,
        paddingVertical: 1.5,
        borderRadius: 10,
        minWidth: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabCountText: {
        fontSize: 10.5,
        fontWeight: '800',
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
        paddingTop: 6,
    },
    listContainer: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    notificationCard: {
        marginHorizontal: 16,
        marginBottom: 10,
        borderRadius: 20,
        borderWidth: 1,
        padding: 14,
    },
    cardInner: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 14,
    },
    avatarImage: {
        width: 46,
        height: 46,
        borderRadius: 23,
    },
    fallbackAvatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
    },
    floatingTypeBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 19,
        height: 19,
        borderRadius: 9.5,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
    },
    infoWrapper: {
        flex: 1,
        marginRight: 10,
    },
    contentText: {
        fontSize: 13.5,
        lineHeight: 19,
    },
    actorName: {
        fontWeight: '800',
        letterSpacing: -0.1,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 6,
    },
    timeText: {
        fontSize: 11.5,
        fontWeight: '500',
    },
    rightActionWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    postThumbnail: {
        width: 44,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
});

