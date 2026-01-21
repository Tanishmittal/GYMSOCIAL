import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { EmptyState } from '@/components/ui/empty-state';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { AppNotification, NotificationsService } from '@/services/notifications.service';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type NotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';

export default function NotificationsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user, loading: authLoading } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<AppNotification[]>([]);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const getIcon = (type: NotificationType) => {
        switch (type) {
            case 'like': return { name: 'heart', color: '#F04438' };
            case 'comment': return { name: 'chatbubble', color: primaryColor };
            case 'follow': return { name: 'person-add', color: '#2E90FA' };
            case 'booking': return { name: 'calendar', color: '#12B76A' };
            case 'system': return { name: 'trophy', color: '#FDB022' };
            default: return { name: 'notifications', color: primaryColor };
        }
    };

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            setLoading(false);
            setItems([]);
            return;
        }

        let mounted = true;
        (async () => {
            setLoading(true);
            setError(null);
            const res = await NotificationsService.listForCurrentUser(50);
            if (!mounted) return;
            if (res.error) {
                // @ts-ignore
                setError(res.error.message || 'Failed to load notifications');
                setItems([]);
            } else {
                setItems(res.data ?? []);
            }
            setLoading(false);
        })();

        return () => {
            mounted = false;
        };
    }, [authLoading, user?.id]);

    if (authLoading || loading) {
        return (
            <ThemedView style={styles.container}>
                <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color={textColor} />
                    </TouchableOpacity>
                    <ThemedText style={styles.headerTitle}>Notifications</ThemedText>
                    <View style={styles.backButton} />
                </View>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>Loading notifications...</ThemedText>
                </View>
            </ThemedView>
        );
    }

    if (!user) {
        return (
            <ThemedView style={styles.container}>
                <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color={textColor} />
                    </TouchableOpacity>
                    <ThemedText style={styles.headerTitle}>Notifications</ThemedText>
                    <View style={styles.backButton} />
                </View>
                <EmptyState
                    title="Sign in to see notifications"
                    description="Likes, comments, follows, and system updates will appear here."
                />
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color={textColor} />
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>Notifications</ThemedText>
                <TouchableOpacity>
                    <ThemedText style={{ color: primaryColor, fontWeight: '600' }}>Filter</ThemedText>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {error ? (
                    <EmptyState
                        title="Failed to load notifications"
                        description={error}
                        actionLabel="Retry"
                        onActionPress={async () => {
                            setLoading(true);
                            setError(null);
                            const res = await NotificationsService.listForCurrentUser(50);
                            if (res.error) {
                                // @ts-ignore
                                setError(res.error.message || 'Failed to load notifications');
                                setItems([]);
                            } else {
                                setItems(res.data ?? []);
                            }
                            setLoading(false);
                        }}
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
                            >
                                <View style={styles.itemLeft}>
                                    <View style={styles.iconWrapper}>
                                        {item.actor?.avatar ? (
                                            <Image source={{ uri: item.actor.avatar }} style={styles.userAvatar} />
                                        ) : (
                                            <View style={[styles.typeIcon, { backgroundColor: icon.color + '15' }]}>
                                                <Ionicons name={icon.name as any} size={20} color={icon.color} />
                                            </View>
                                        )}
                                        {item.actor?.avatar && (
                                            <View style={[styles.miniIcon, { backgroundColor: icon.color }]}>
                                                <Ionicons name={icon.name as any} size={8} color="#FFF" />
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
        </ThemedView>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    backButton: {
        width: 40,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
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
