import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { ChatMessage, ConversationSummary, MessageService } from '@/services/message.service';
import { useNavigation } from '@/ui-state/navigation-context';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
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

export function FloatingChat() {
    const { width } = useWindowDimensions();
    const { user } = useAuth();
    const { isChatOpen, setChatOpen, activeConvoId, setActiveConvoId } = useNavigation();
    const [conversations, setConversations] = useState<ConversationSummary[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [messageText, setMessageText] = useState('');
    const [loadingConvos, setLoadingConvos] = useState(false);
    const [loadingMsgs, setLoadingMsgs] = useState(false);
    const scrollViewRef = useRef<ScrollView>(null);

    // Theme colors
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const isLargeScreen = width >= 768;

    // Fetch Conversations
    useEffect(() => {
        if (!user?.id || !isChatOpen) return;
        const loadConvos = async () => {
            setLoadingConvos(true);
            const { data } = await MessageService.getConversations(user.id);
            setConversations(data || []);
            setLoadingConvos(false);
        };
        loadConvos();
    }, [user?.id, isChatOpen]);

    // Fetch Active Conversation Messages & Subscribe
    useEffect(() => {
        if (!user?.id || !activeConvoId) {
            setMessages([]);
            return;
        }

        const loadMsgs = async () => {
            setLoadingMsgs(true);
            const { data } = await MessageService.getMessages(user.id, activeConvoId);
            setMessages(data || []);
            setLoadingMsgs(false);
        };
        loadMsgs();

        // Realtime subscription
        const unsubscribe = MessageService.subscribeToMessages(user.id, (newMsg) => {
            if (newMsg.sender_id === activeConvoId || newMsg.receiver_id === activeConvoId) {
                setMessages((prev) => [...prev, newMsg]);
            }
        });

        return () => {
            unsubscribe();
        };
    }, [user?.id, activeConvoId]);

    if (!isLargeScreen) return null;

    const currentConvo = conversations.find(c => c.id === activeConvoId);

    const handleSend = async () => {
        if (!messageText.trim() || !user?.id || !activeConvoId) return;
        const text = messageText.trim();
        setMessageText('');

        const optimisticMsg: ChatMessage = {
            id: Date.now().toString(),
            sender_id: user.id,
            receiver_id: activeConvoId,
            content: text,
            is_read: false,
            created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, optimisticMsg]);
        await MessageService.sendMessage(user.id, activeConvoId, text);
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
                            {currentConvo?.user.avatar ? (
                                <Image source={{ uri: currentConvo.user.avatar }} style={styles.headerAvatar} />
                            ) : (
                                <View style={[styles.headerAvatar, { backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center' }]}>
                                    <ThemedText style={{ color: '#FFF', fontSize: 10, fontWeight: 'bold' }}>
                                        {(currentConvo?.user.name || 'U')[0].toUpperCase()}
                                    </ThemedText>
                                </View>
                            )}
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
                    {loadingConvos ? (
                        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                            <ActivityIndicator size="small" color={primaryColor} />
                        </View>
                    ) : (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {conversations.length === 0 ? (
                                <View style={{ padding: 20, alignItems: 'center' }}>
                                    <ThemedText style={{ color: secondaryText, fontSize: 12, textAlign: 'center' }}>
                                        No active chats yet.
                                    </ThemedText>
                                </View>
                            ) : (
                                conversations.map((conv) => (
                                    <TouchableOpacity
                                        key={conv.id}
                                        style={[
                                            styles.convItem,
                                            { borderBottomColor: borderColor },
                                            activeConvoId === conv.id && { backgroundColor: backgroundColor }
                                        ]}
                                        onPress={() => setActiveConvoId(conv.id)}
                                    >
                                        {conv.user.avatar ? (
                                            <Image source={{ uri: conv.user.avatar }} style={styles.avatar} />
                                        ) : (
                                            <View style={[styles.avatar, { backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center' }]}>
                                                <ThemedText style={{ color: '#FFF', fontSize: 14, fontWeight: 'bold' }}>
                                                    {(conv.user.name || 'U')[0].toUpperCase()}
                                                </ThemedText>
                                            </View>
                                        )}
                                        <View style={styles.convDetails}>
                                            <View style={styles.convTop}>
                                                <ThemedText style={styles.userName} numberOfLines={1}>{conv.user.name}</ThemedText>
                                            </View>
                                            <ThemedText style={[styles.lastMsg, { color: secondaryText }]} numberOfLines={1}>
                                                {conv.lastMessage}
                                            </ThemedText>
                                        </View>
                                    </TouchableOpacity>
                                ))
                            )}
                        </ScrollView>
                    )}
                </View>

                {/* Right Column: Active Chat */}
                <View style={styles.rightColumn}>
                    {activeConvoId ? (
                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                            style={{ flex: 1 }}
                        >
                            {loadingMsgs ? (
                                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                                    <ActivityIndicator size="small" color={primaryColor} />
                                </View>
                            ) : (
                                <ScrollView
                                    ref={scrollViewRef}
                                    style={styles.chatScroll}
                                    contentContainerStyle={styles.chatContent}
                                    onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                                >
                                    {messages.map((msg) => {
                                        const isMine = msg.sender_id === user?.id;
                                        return (
                                            <View
                                                key={msg.id}
                                                style={[
                                                    styles.msgWrapper,
                                                    isMine ? styles.myMsg : styles.otherMsg
                                                ]}
                                            >
                                                <View style={[
                                                    styles.bubble,
                                                    { backgroundColor: isMine ? primaryColor : backgroundColor }
                                                ]}>
                                                    <ThemedText style={{ color: isMine ? '#FFF' : textColor, fontSize: 13 }}>
                                                        {msg.content}
                                                    </ThemedText>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            )}

                            <View style={[styles.inputBar, { borderTopColor: borderColor }]}>
                                <TextInput
                                    style={[styles.input, { color: textColor, backgroundColor }]}
                                    placeholder="Message..."
                                    placeholderTextColor={secondaryText}
                                    value={messageText}
                                    onChangeText={setMessageText}
                                    onSubmitEditing={handleSend}
                                />
                                <TouchableOpacity onPress={handleSend}>
                                    <IconSymbol name="paperplane.fill" size={20} color={messageText.trim() ? primaryColor : secondaryText} />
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
