import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { NotificationsService } from '@/services/notifications.service';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useNotificationsPage } from './useNotificationsPage';

type NotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';

export function NotificationsPage() {
    const router = useRouter();
    const {
        user,
        authLoading,
        loading,
        error,
        items,
        retryLoad,
    } = useNotificationsPage();

    const primaryColor = useThemeColor({}, 'primary');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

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
                router.push('/(tabs)');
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
        await NotificationsService.markAllAsRead();
        retryLoad();
    };

    const getIcon = (type: NotificationType) => {
        switch (type) {
            case 'like': return { name: 'heart.fill', color: '#F04438' };
            case 'comment': return { name: 'bubble.left.fill', color: primaryColor };
            case 'follow': return { name: 'person.badge.plus.fill', color: '#2E90FA' };
            case 'booking': return { name: 'calendar.fill', color: '#12B76A' };
            case 'system': return { name: 'trophy.fill', color: '#FDB022' };
            default: return { name: 'bell.fill', color: primaryColor };
        }
    };

    const renderContent = () => {
        if (authLoading || loading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>Loading notifications...</ThemedText>
                </View>
            );
        }

        if (!user) {
            return (
                <EmptyState
                    title="Sign in to see notifications"
                    description="Likes, comments, follows, and system updates will appear here."
                />
            );
        }

        return (
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={loading} onRefresh={retryLoad} tintColor={primaryColor} />
                }
            >
                {error ? (
                    <EmptyState
                        title="Failed to load notifications"
                        description={error}
                        actionLabel="Retry"
                        onActionPress={retryLoad}
                    />
                ) : items.length === 0 ? (
                    <EmptyState
                        title="No notifications yet"
                        description="When someone likes, comments, or follows you, you’ll see it here."
                    />
                ) : (
                    items.map((item) => {
                        const icon = getIcon(item.type as NotificationType);
                        return (
                            <TouchableOpacity
                                key={item.id}
                                style={[
                                    styles.notificationItem,
                                    { borderBottomColor: borderColor },
                                    item.isUnread && { backgroundColor: primaryColor + '05' }
                                ]}
                                onPress={() => handleNotificationPress(item)}
                            >
                                <View style={styles.itemLeft}>
                                    <View style={styles.iconWrapper}>
                                        {item.actor?.avatar ? (
                                            <Image source={{ uri: item.actor.avatar }} style={styles.userAvatar} />
                                        ) : (
                                            <View style={[styles.typeIcon, { backgroundColor: icon.color + '15' }]}>
                                                <IconSymbol name={icon.name as any} size={24} color={icon.color} />
                                            </View>
                                        )}
                                        {item.actor?.avatar && (
                                            <View style={[styles.miniIcon, { backgroundColor: icon.color }]}>
                                                <IconSymbol name={icon.name as any} size={10} color="#FFF" />
                                            </View>
                                        )}
                                    </View>

                                    <View style={styles.contentWrapper}>
                                        <View style={styles.textRow}>
                                            <ThemedText style={styles.contentText}>
                                                {item.actor?.name && <ThemedText style={styles.userName}>{item.actor.name} </ThemedText>}
                                                {item.content}
                                            </ThemedText>
                                        </View>
                                        <ThemedText style={[styles.timeText, { color: secondaryText }]}>{item.time}</ThemedText>
                                    </View>
                                </View>

                                {item.postImage && (
                                    <Image source={{ uri: item.postImage }} style={styles.postThumbnail} />
                                )}

                                {item.isUnread && (
                                    <View style={[styles.unreadDot, { backgroundColor: primaryColor }]} />
                                )}
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>
        );
    };

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ThemedView style={styles.container}>
                <ScreenHeader
                    title="Notifications"
                    leftAction="back"
                    rightActions={
                        items.some(i => i.isUnread)
                            ? [{ label: 'Read all', onPress: handleMarkAllRead }]
                            : []
                    }
                />
                {renderContent()}
            </ThemedView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: 20,
    },
    loadingText: {
        opacity: 0.7,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    notificationItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        justifyContent: 'space-between',
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 12,
    },
    iconWrapper: {
        position: 'relative',
        marginRight: 16,
    },
    userAvatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
    },
    typeIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    miniIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 16,
        height: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
    },
    contentWrapper: {
        flex: 1,
    },
    textRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    userName: {
        fontWeight: 'bold',
    },
    contentText: {
        fontSize: 14,
        lineHeight: 20,
    },
    timeText: {
        fontSize: 12,
        marginTop: 4,
    },
    postThumbnail: {
        width: 44,
        height: 44,
        borderRadius: 8,
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginLeft: 12,
    }
});
