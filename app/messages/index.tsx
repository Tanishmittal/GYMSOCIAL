import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Image,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Conversation {
    id: string;
    user: {
        name: string;
        avatar: string;
        isOnline: boolean;
    };
    lastMessage: string;
    time: string;
    unreadCount: number;
}

const MOCK_CONVERSATIONS: Conversation[] = [
    {
        id: '1',
        user: {
            name: 'Sarah Wilson',
            avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
            isOnline: true
        },
        lastMessage: 'Definitely down for legs tomorrow! 🦵',
        time: '2m',
        unreadCount: 2
    },
    {
        id: '2',
        user: {
            name: 'Alex Johnson',
            avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200',
            isOnline: false
        },
        lastMessage: 'What\'s your routine for chest day?',
        time: '45m',
        unreadCount: 0
    },
    {
        id: '3',
        user: {
            name: 'David Smith',
            avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200',
            isOnline: true
        },
        lastMessage: 'Bro, you killed that PR! 🔥',
        time: '2h',
        unreadCount: 0
    },
    {
        id: '4',
        user: {
            name: 'Iron Paradise Gym',
            avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200',
            isOnline: true
        },
        lastMessage: 'New class scheduled: Powerlifting 101',
        time: '5h',
        unreadCount: 0
    }
];

export default function MessagesInboxScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [search, setSearch] = useState('');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color={textColor} />
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>Messages</ThemedText>
                <TouchableOpacity>
                    <Ionicons name="create-outline" size={24} color={primaryColor} />
                </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
                <View style={[styles.searchBar, { backgroundColor: cardColor, borderColor }]}>
                    <Ionicons name="search" size={18} color={secondaryText} />
                    <TextInput
                        style={[styles.searchInput, { color: textColor }]}
                        placeholder="Search messages..."
                        placeholderTextColor={secondaryText}
                        value={search}
                        onChangeText={setSearch}
                    />
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Active Conversations */}
                {MOCK_CONVERSATIONS.map((conv) => (
                    <TouchableOpacity
                        key={conv.id}
                        style={[styles.convItem, { borderBottomColor: borderColor }]}
                        onPress={() => router.push(`/messages/${conv.id}`)}
                    >
                        <View style={styles.avatarWrapper}>
                            <Image source={{ uri: conv.user.avatar }} style={styles.avatar} />
                            {conv.user.isOnline && (
                                <View style={[styles.onlineIndicator, { borderColor: backgroundColor }]} />
                            )}
                        </View>

                        <View style={styles.convContent}>
                            <View style={styles.convHeader}>
                                <ThemedText style={styles.userName}>{conv.user.name}</ThemedText>
                                <ThemedText style={[styles.timeText, { color: secondaryText }]}>{conv.time}</ThemedText>
                            </View>
                            <View style={styles.convFooter}>
                                <ThemedText
                                    style={[styles.lastMessage, conv.unreadCount > 0 && { fontWeight: '600', color: textColor }]}
                                    numberOfLines={1}
                                >
                                    {conv.lastMessage}
                                </ThemedText>
                                {conv.unreadCount > 0 && (
                                    <View style={[styles.unreadBadge, { backgroundColor: primaryColor }]}>
                                        <ThemedText style={styles.unreadText}>{conv.unreadCount}</ThemedText>
                                    </View>
                                )}
                            </View>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={borderColor} />
                    </TouchableOpacity>
                ))}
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
    searchContainer: {
        padding: 20,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    convItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 16,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#12B76A',
        borderWidth: 2,
    },
    convContent: {
        flex: 1,
        marginRight: 8,
    },
    convHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 16,
        fontWeight: '700',
    },
    timeText: {
        fontSize: 12,
    },
    convFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lastMessage: {
        fontSize: 14,
        color: '#667085',
        flex: 1,
        marginRight: 8,
    },
    unreadBadge: {
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    unreadText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: 'bold',
    }
});
