import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    Image,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type NotificationType = 'like' | 'comment' | 'follow' | 'booking' | 'system';

interface Notification {
    id: string;
    type: NotificationType;
    user?: {
        name: string;
        avatar: string;
    };
    content: string;
    time: string;
    isUnread: boolean;
    postImage?: string;
}

const MOCK_NOTIFICATIONS: Notification[] = [
    {
        id: '1',
        type: 'follow',
        user: { name: 'Sarah Wilson', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200' },
        content: 'started following you',
        time: '2m',
        isUnread: true
    },
    {
        id: '2',
        type: 'like',
        user: { name: 'Alex Johnson', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200' },
        content: 'liked your workout post',
        time: '15m',
        isUnread: true,
        postImage: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200'
    },
    {
        id: '3',
        type: 'booking',
        content: 'Your session at Gold\'s Gym is confirmed!',
        time: '1h',
        isUnread: false
    },
    {
        id: '4',
        type: 'comment',
        user: { name: 'David Smith', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200' },
        content: 'commented: "Incredible volume! Keep it up 🔥"',
        time: '3h',
        isUnread: false,
        postImage: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200'
    },
    {
        id: '5',
        type: 'system',
        content: 'New Achievement! You\'ve completed 10 workouts this month.',
        time: '5h',
        isUnread: false
    }
];

export default function NotificationsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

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
                {MOCK_NOTIFICATIONS.map((item) => {
                    const icon = getIcon(item.type);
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
                                    {item.user ? (
                                        <Image source={{ uri: item.user.avatar }} style={styles.userAvatar} />
                                    ) : (
                                        <View style={[styles.typeIcon, { backgroundColor: icon.color + '15' }]}>
                                            <Ionicons name={icon.name as any} size={20} color={icon.color} />
                                        </View>
                                    )}
                                    {item.user && (
                                        <View style={[styles.miniIcon, { backgroundColor: icon.color }]}>
                                            <Ionicons name={icon.name as any} size={8} color="#FFF" />
                                        </View>
                                    )}
                                </View>

                                <View style={styles.contentWrapper}>
                                    <View style={styles.textRow}>
                                        <ThemedText style={styles.contentText}>
                                            {item.user && <ThemedText style={styles.userName}>{item.user.name} </ThemedText>}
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
                })}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
