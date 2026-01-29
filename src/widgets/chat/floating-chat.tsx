import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useNavigation } from '@/ui-state/navigation-context';
import React, { useRef, useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';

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
    }
];

const MOCK_MESSAGES = [
    { id: '1', text: 'Hey Marcus! Saw you at the gym today. That bench set was insane! 🔥', senderId: 'sarah', time: '10:30 AM' },
    { id: '2', text: 'Thanks Sarah! Felt good today. Going for a new PR next week.', senderId: 'me', time: '10:35 AM' },
    { id: '3', text: 'Definitely down for legs tomorrow! 🦵', senderId: 'sarah', time: '10:36 AM' },
    { id: '4', text: 'Sweet! What time are you thinking? I\'ll be there around 5pm.', senderId: 'me', time: '10:40 AM' },
];

export function FloatingChat() {
    const { width } = useWindowDimensions();
    const { isChatOpen, setChatOpen, activeConvoId, setActiveConvoId } = useNavigation();
    const [message, setMessage] = useState('');
    const scrollViewRef = useRef<ScrollView>(null);

    // Theme colors
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const isLargeScreen = width >= 768;

    if (!isLargeScreen) return null;

    const currentConvo = MOCK_CONVERSATIONS.find(c => c.id === activeConvoId);

    const handleSend = () => {
        if (!message.trim()) return;
        setMessage('');
    };

    if (!isChatOpen) {
        return (
            <TouchableOpacity
                style={[styles.minimizedTab, { backgroundColor: primaryColor }]}
                onPress={() => setChatOpen(true)}
            >
                <IconSymbol name="chatbubble.2.fill" size={20} color="#FFF" />
                <ThemedText style={styles.tabText}>Chats</ThemedText>
            </TouchableOpacity>
        );
    }

    return (
        <ThemedView style={[styles.tray, { backgroundColor: cardColor, borderColor }]}>
            {/* Unified Header */}
            <View style={[styles.header, { borderBottomColor: borderColor }]}>
                <View style={styles.headerLeft}>
                    <ThemedText style={styles.headerTitle}>Messages</ThemedText>
                </View>

                <View style={[styles.headerRight, activeConvoId ? { borderLeftWidth: 1, borderLeftColor: borderColor } : {}]}>
                    {activeConvoId && (
                        <View style={styles.headerRecipient}>
                            <Image source={{ uri: currentConvo?.user.avatar }} style={styles.headerAvatar} />
                            <ThemedText style={styles.headerTitle}>{currentConvo?.user.name}</ThemedText>
                        </View>
                    )}
                    <TouchableOpacity onPress={() => setChatOpen(false)} style={styles.closeBtn}>
                        <IconSymbol name="minus" size={24} color={secondaryText} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Two Column Content */}
            <View style={styles.content}>
                {/* Left Column: Inbox */}
                <View style={[styles.leftColumn, { borderRightColor: borderColor }]}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        {MOCK_CONVERSATIONS.map((conv) => (
                            <TouchableOpacity
                                key={conv.id}
                                style={[
                                    styles.convItem,
                                    { borderBottomColor: borderColor },
                                    activeConvoId === conv.id && { backgroundColor: backgroundColor }
                                ]}
                                onPress={() => setActiveConvoId(conv.id)}
                            >
                                <Image source={{ uri: conv.user.avatar }} style={styles.avatar} />
                                <View style={styles.convDetails}>
                                    <View style={styles.convTop}>
                                        <ThemedText style={styles.userName} numberOfLines={1}>{conv.user.name}</ThemedText>
                                        <ThemedText style={[styles.timeText, { color: secondaryText }]}>{conv.time}</ThemedText>
                                    </View>
                                    <ThemedText style={[styles.lastMsg, { color: secondaryText }]} numberOfLines={1}>
                                        {conv.lastMessage}
                                    </ThemedText>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                {/* Right Column: Active Chat */}
                <View style={styles.rightColumn}>
                    {activeConvoId ? (
                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                            style={{ flex: 1 }}
                        >
                            <ScrollView
                                ref={scrollViewRef}
                                style={styles.chatScroll}
                                contentContainerStyle={styles.chatContent}
                                onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                            >
                                {MOCK_MESSAGES.map((msg) => (
                                    <View
                                        key={msg.id}
                                        style={[
                                            styles.msgWrapper,
                                            msg.senderId === 'me' ? styles.myMsg : styles.otherMsg
                                        ]}
                                    >
                                        <View style={[
                                            styles.bubble,
                                            { backgroundColor: msg.senderId === 'me' ? primaryColor : backgroundColor }
                                        ]}>
                                            <ThemedText style={{ color: msg.senderId === 'me' ? '#FFF' : textColor, fontSize: 13 }}>
                                                {msg.text}
                                            </ThemedText>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>

                            <View style={[styles.inputBar, { borderTopColor: borderColor }]}>
                                <TextInput
                                    style={[styles.input, { color: textColor, backgroundColor }]}
                                    placeholder="Message..."
                                    placeholderTextColor={secondaryText}
                                    value={message}
                                    onChangeText={setMessage}
                                />
                                <TouchableOpacity onPress={handleSend}>
                                    <IconSymbol name="paperplane.fill" size={20} color={message.trim() ? primaryColor : secondaryText} />
                                </TouchableOpacity>
                            </View>
                        </KeyboardAvoidingView>
                    ) : (
                        <View style={styles.placeholder}>
                            <IconSymbol name="chatbubble" size={48} color={borderColor} />
                            <ThemedText style={{ color: secondaryText, marginTop: 12 }}>
                                Select a conversation to start chatting
                            </ThemedText>
                        </View>
                    )}
                </View>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    minimizedTab: {
        position: 'absolute',
        bottom: 0,
        right: 40,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 5,
        zIndex: 1000,
    },
    tabText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    tray: {
        position: 'absolute',
        bottom: 0,
        right: 40,
        width: 750, // Wider for two columns
        height: 500,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
        zIndex: 1000,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        height: 50,
        borderBottomWidth: 1,
    },
    headerLeft: {
        width: 250,
        justifyContent: 'center',
        paddingHorizontal: 16,
    },
    headerRight: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    headerRecipient: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerTitle: {
        fontSize: 15,
        fontWeight: 'bold',
    },
    headerAvatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
    },
    closeBtn: {
        padding: 4,
    },
    content: {
        flex: 1,
        flexDirection: 'row',
    },
    leftColumn: {
        width: 250,
        borderRightWidth: 1,
    },
    rightColumn: {
        flex: 1,
    },
    convItem: {
        flexDirection: 'row',
        padding: 12,
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
    },
    convDetails: {
        flex: 1,
    },
    convTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    userName: {
        fontSize: 13,
        fontWeight: 'bold',
        flex: 1,
        marginRight: 4,
    },
    timeText: {
        fontSize: 10,
    },
    lastMsg: {
        fontSize: 12,
    },
    chatScroll: {
        flex: 1,
    },
    chatContent: {
        padding: 12,
        gap: 10,
    },
    msgWrapper: {
        maxWidth: '85%',
    },
    myMsg: {
        alignSelf: 'flex-end',
    },
    otherMsg: {
        alignSelf: 'flex-start',
    },
    bubble: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderTopWidth: 1,
        gap: 10,
    },
    input: {
        flex: 1,
        height: 36,
        borderRadius: 18,
        paddingHorizontal: 12,
        fontSize: 13,
    },
    placeholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    }
});
