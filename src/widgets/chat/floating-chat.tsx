import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { ChatMessage, ConversationSummary, MessageService, parseMessageMedia } from '@/services/message.service';
import { StorageService } from '@/services/storage.service';
import { useNavigation } from '@/ui-state/navigation-context';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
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
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [viewerImage, setViewerImage] = useState<string | null>(null);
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

    const pickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.8,
            });

            if (!result.canceled && result.assets?.[0]?.uri) {
                setSelectedImage(result.assets[0].uri);
            }
        } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not open image library');
        }
    };

    const handleSend = async () => {
        if ((!messageText.trim() && !selectedImage) || !user?.id || !activeConvoId || isUploading) return;
        const text = messageText.trim();
        const localImg = selectedImage;

        setMessageText('');
        setSelectedImage(null);

        const optimisticMsg: ChatMessage = {
            id: Date.now().toString(),
            sender_id: user.id,
            receiver_id: activeConvoId,
            content: text,
            media_url: localImg,
            media_type: localImg ? 'image' : null,
            is_read: false,
            created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, optimisticMsg]);

        let uploadedUrl: string | undefined = undefined;
        if (localImg) {
            setIsUploading(true);
            try {
                const uploadRes = await StorageService.uploadImage('posts', 'chat_media', localImg);
                if (uploadRes.data) {
                    uploadedUrl = uploadRes.data;
                }
            } catch (err) {
                console.error('Error uploading chat image:', err);
            } finally {
                setIsUploading(false);
            }
        }

        await MessageService.sendMessage(user.id, activeConvoId, text, uploadedUrl || localImg || undefined);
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
                            <Avatar
                                uri={currentConvo?.user.avatar}
                                name={currentConvo?.user.name}
                                isOnline={currentConvo?.user.isOnline}
                                size={24}
                            />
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
                                        <Avatar
                                            uri={conv.user.avatar}
                                            name={conv.user.name}
                                            isOnline={conv.user.isOnline}
                                            size={40}
                                        />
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
                                        const { imageUrl, text, isStoryReply, hasImage, hasText } = parseMessageMedia(msg);

                                        return (
                                            <View
                                                key={msg.id}
                                                style={[
                                                    styles.msgWrapper,
                                                    isMine ? styles.myMsg : styles.otherMsg
                                                ]}
                                            >
                                                {isStoryReply ? (
                                                    <View style={[
                                                        styles.storyReplyBubble,
                                                        isMine
                                                            ? { backgroundColor: primaryColor }
                                                            : { backgroundColor: cardColor, borderWidth: 1, borderColor }
                                                    ]}>
                                                        {/* Story Header */}
                                                        <View style={styles.storyReplyHeader}>
                                                            <IconSymbol
                                                                name="sparkles"
                                                                size={12}
                                                                color={isMine ? 'rgba(255,255,255,0.9)' : primaryColor}
                                                            />
                                                            <ThemedText style={[
                                                                styles.storyReplyHeaderText,
                                                                { color: isMine ? 'rgba(255,255,255,0.85)' : secondaryText }
                                                            ]}>
                                                                {isMine ? 'Replied to their story' : 'Replied to your story'}
                                                            </ThemedText>
                                                        </View>

                                                        {/* Story Thumbnail */}
                                                        {imageUrl ? (
                                                            <TouchableOpacity
                                                                activeOpacity={0.9}
                                                                onPress={() => setViewerImage(imageUrl)}
                                                                style={styles.storyCardContainer}
                                                            >
                                                                <Image
                                                                    source={{ uri: imageUrl }}
                                                                    style={styles.storyCardImage}
                                                                    resizeMode="cover"
                                                                />
                                                                <View style={styles.storyBadge}>
                                                                    <IconSymbol name="play.circle.fill" size={10} color="#FFF" />
                                                                    <ThemedText style={styles.storyBadgeText}>Story</ThemedText>
                                                                </View>
                                                            </TouchableOpacity>
                                                        ) : null}

                                                        {/* Reply Message */}
                                                        {hasText ? (
                                                            <ThemedText style={[
                                                                styles.bubbleText,
                                                                styles.storyReplyMsgText,
                                                                { color: isMine ? '#FFF' : textColor }
                                                            ]}>
                                                                {text}
                                                            </ThemedText>
                                                        ) : null}
                                                    </View>
                                                ) : (
                                                    <View style={[
                                                        styles.bubble,
                                                        hasImage ? styles.bubbleWithImage : null,
                                                        isMine
                                                            ? { backgroundColor: primaryColor }
                                                            : { backgroundColor: cardColor, borderWidth: 1, borderColor }
                                                    ]}>
                                                        {imageUrl ? (
                                                            <TouchableOpacity
                                                                activeOpacity={0.9}
                                                                onPress={() => setViewerImage(imageUrl)}
                                                                style={styles.imageWrapper}
                                                            >
                                                                <Image
                                                                    source={{ uri: imageUrl }}
                                                                    style={styles.messageImage}
                                                                    resizeMode="cover"
                                                                />
                                                            </TouchableOpacity>
                                                        ) : null}

                                                        {hasText ? (
                                                            <ThemedText style={[
                                                                styles.bubbleText,
                                                                hasImage ? styles.captionText : null,
                                                                { color: isMine ? '#FFF' : textColor }
                                                            ]}>
                                                                {text}
                                                            </ThemedText>
                                                        ) : null}
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            )}

                            {/* Image Attachment Preview */}
                            {selectedImage && (
                                <View style={[styles.previewStrip, { backgroundColor: cardColor, borderTopColor: borderColor }]}>
                                    <Image source={{ uri: selectedImage }} style={styles.previewThumb} />
                                    <View style={styles.previewMeta}>
                                        <ThemedText style={styles.previewTitle}>Photo Attached</ThemedText>
                                        <ThemedText style={[styles.previewSub, { color: secondaryText }]}>
                                            Press enter or send
                                        </ThemedText>
                                    </View>
                                    <TouchableOpacity style={styles.removeBtn} onPress={() => setSelectedImage(null)}>
                                        <IconSymbol name="xmark.circle.fill" size={20} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>
                            )}

                            <View style={[styles.inputBar, { borderTopColor: borderColor }]}>
                                <TouchableOpacity
                                    style={[styles.attachBtn, { backgroundColor }]}
                                    onPress={pickImage}
                                    disabled={isUploading}
                                >
                                    <IconSymbol name="plus" size={18} color={secondaryText} />
                                </TouchableOpacity>

                                <TextInput
                                    style={[styles.input, { color: textColor, backgroundColor }]}
                                    placeholder={selectedImage ? 'Add caption...' : 'Message...'}
                                    placeholderTextColor={secondaryText}
                                    value={messageText}
                                    onChangeText={setMessageText}
                                    onSubmitEditing={handleSend}
                                    editable={!isUploading}
                                />

                                <TouchableOpacity
                                    onPress={handleSend}
                                    disabled={isUploading || (!messageText.trim() && !selectedImage)}
                                    style={styles.sendBtn}
                                >
                                    {isUploading ? (
                                        <ActivityIndicator size="small" color={primaryColor} />
                                    ) : (
                                        <IconSymbol
                                            name="paperplane.fill"
                                            size={20}
                                            color={messageText.trim() || selectedImage ? primaryColor : secondaryText}
                                        />
                                    )}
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

            {/* Fullscreen Image Viewer Modal */}
            <ImageViewerModal
                visible={!!viewerImage}
                images={viewerImage ? [viewerImage] : []}
                initialIndex={0}
                onClose={() => setViewerImage(null)}
            />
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
    bubbleWithImage: {
        paddingHorizontal: 0,
        paddingVertical: 0,
        overflow: 'hidden',
    },
    imageWrapper: {
        overflow: 'hidden',
    },
    messageImage: {
        width: 220,
        height: 180,
    },
    bubbleText: {
        fontSize: 13,
        lineHeight: 18,
    },
    storyReplyBubble: {
        padding: 8,
        borderRadius: 14,
        width: 200,
        maxWidth: '100%',
    },
    storyReplyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 6,
    },
    storyReplyHeaderText: {
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    storyCardContainer: {
        width: '100%',
        height: 160,
        borderRadius: 10,
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#000',
    },
    storyCardImage: {
        width: '100%',
        height: '100%',
    },
    storyBadge: {
        position: 'absolute',
        bottom: 6,
        left: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(0,0,0,0.65)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
    },
    storyBadgeText: {
        color: '#FFF',
        fontSize: 9,
        fontWeight: 'bold',
    },
    storyReplyMsgText: {
        marginTop: 6,
        paddingHorizontal: 2,
    },
    captionText: {
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    previewStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderTopWidth: 1,
        gap: 10,
    },
    previewThumb: {
        width: 36,
        height: 36,
        borderRadius: 6,
    },
    previewMeta: {
        flex: 1,
    },
    previewTitle: {
        fontSize: 12,
        fontWeight: '600',
    },
    previewSub: {
        fontSize: 10,
        marginTop: 1,
    },
    removeBtn: {
        padding: 2,
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderTopWidth: 1,
        gap: 8,
    },
    attachBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        flex: 1,
        height: 36,
        borderRadius: 18,
        paddingHorizontal: 12,
        fontSize: 13,
    },
    sendBtn: {
        padding: 4,
    },
    placeholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    }
});
