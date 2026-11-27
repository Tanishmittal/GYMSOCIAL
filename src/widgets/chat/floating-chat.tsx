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
import { formatMessageDateDivider, formatMessageTime } from '@/utils/date';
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
    useColorScheme,
    useWindowDimensions,
    View,
} from 'react-native';

const isSingleEmoji = (str: string) => {
    const trimmed = str.trim();
    if (!trimmed) return false;
    try {
        const emojiRegex = /^(\p{Extended_Pictographic}|\p{Emoji_Presentation}){1,3}$/u;
        return emojiRegex.test(trimmed);
    } catch {
        return false;
    }
};

const isDifferentDay = (date1?: string, date2?: string) => {
    if (!date1 || !date2) return true;
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    return (
        d1.getFullYear() !== d2.getFullYear() ||
        d1.getMonth() !== d2.getMonth() ||
        d1.getDate() !== d2.getDate()
    );
};

export function FloatingChat() {
    const { width } = useWindowDimensions();
    const isDark = useColorScheme() === 'dark';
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
    const scrollViewRef = useRef<any>(null);

    // Theme colors
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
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

    const currentConvo = conversations.find((c) => c.id === activeConvoId);
    const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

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

    const handleSend = async (overrideText?: string) => {
        const textToSend = overrideText !== undefined ? overrideText : messageText;
        if ((!textToSend.trim() && !selectedImage) || !user?.id || !activeConvoId || isUploading) return;
        const text = textToSend.trim();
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
                style={[
                    styles.minimizedTab,
                    {
                        backgroundColor: isDark ? '#1C1C22' : '#0F172A',
                        borderColor: isDark ? '#2C2C36' : '#1E293B',
                    },
                ]}
                onPress={() => setChatOpen(true)}
                activeOpacity={0.85}
            >
                <IconSymbol name="chatbubble.2.fill" size={18} color="#FFFFFF" />
                <ThemedText style={styles.tabText}>Chats</ThemedText>
                {totalUnread > 0 && (
                    <View style={styles.tabBadge}>
                        <ThemedText style={styles.tabBadgeText}>{totalUnread}</ThemedText>
                    </View>
                )}
            </TouchableOpacity>
        );
    }

    return (
        <ThemedView
            style={[
                styles.tray,
                {
                    backgroundColor: isDark ? '#111115' : '#FFFFFF',
                    borderColor: isDark ? '#26262C' : '#E5E7EB',
                },
            ]}
        >
            {/* Unified Top Header */}
            <View
                style={[
                    styles.header,
                    {
                        borderBottomColor: isDark ? '#222228' : '#ECECF2',
                        backgroundColor: isDark ? '#16161D' : '#F9FAFC',
                    },
                ]}
            >
                <View style={styles.headerLeft}>
                    <ThemedText style={styles.headerTitle}>Messages</ThemedText>
                    {totalUnread > 0 && (
                        <View style={[styles.headerUnreadPill, { backgroundColor: primaryColor }]}>
                            <ThemedText style={styles.headerUnreadPillText}>{totalUnread}</ThemedText>
                        </View>
                    )}
                </View>

                <View
                    style={[
                        styles.headerRight,
                        activeConvoId ? { borderLeftWidth: 1, borderLeftColor: isDark ? '#222228' : '#ECECF2' } : {},
                    ]}
                >
                    {activeConvoId ? (
                        <View style={styles.headerRecipient}>
                            <Avatar
                                uri={currentConvo?.user.avatar}
                                name={currentConvo?.user.name}
                                isOnline={currentConvo?.user.isOnline}
                                size={28}
                            />
                            <View>
                                <ThemedText style={styles.recipientName} numberOfLines={1}>
                                    {currentConvo?.user.name}
                                </ThemedText>
                                <ThemedText style={[styles.recipientStatus, { color: '#10B981' }]}>
                                    Active now
                                </ThemedText>
                            </View>
                        </View>
                    ) : (
                        <ThemedText style={[styles.headerSub, { color: secondaryText }]}>
                            Select a chat
                        </ThemedText>
                    )}

                    <TouchableOpacity
                        onPress={() => setChatOpen(false)}
                        style={styles.closeBtn}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <IconSymbol name="xmark" size={17} color={secondaryText} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Two Column Content */}
            <View style={styles.content}>
                {/* Left Column: Inbox List */}
                <View
                    style={[
                        styles.leftColumn,
                        {
                            borderRightColor: isDark ? '#222228' : '#ECECF2',
                            backgroundColor: isDark ? '#0F0F13' : '#F8F9FB',
                        },
                    ]}
                >
                    {loadingConvos ? (
                        <View style={styles.centerContainer}>
                            <ActivityIndicator size="small" color={accentColor} />
                        </View>
                    ) : (
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {conversations.length === 0 ? (
                                <View style={{ padding: 24, alignItems: 'center' }}>
                                    <ThemedText style={{ color: secondaryText, fontSize: 13, textAlign: 'center' }}>
                                        No active chats yet.
                                    </ThemedText>
                                </View>
                            ) : (
                                conversations.map((conv) => {
                                    const isSelected = activeConvoId === conv.id;
                                    const hasUnread = conv.unreadCount > 0;
                                    return (
                                        <TouchableOpacity
                                            key={conv.id}
                                            style={[
                                                styles.convItem,
                                                {
                                                    borderBottomColor: isDark ? '#1C1C22' : '#EFF0F5',
                                                    backgroundColor: isSelected
                                                        ? (isDark ? '#1C1C24' : '#EAEBF2')
                                                        : hasUnread
                                                        ? (isDark ? '#16161D' : '#F2F5FD')
                                                        : 'transparent',
                                                },
                                            ]}
                                            onPress={() => setActiveConvoId(conv.id)}
                                            activeOpacity={0.7}
                                        >
                                            <Avatar
                                                uri={conv.user.avatar}
                                                name={conv.user.name}
                                                isOnline={conv.user.isOnline}
                                                size={38}
                                            />
                                            <View style={styles.convDetails}>
                                                <View style={styles.convTop}>
                                                    <ThemedText style={styles.userName} numberOfLines={1}>
                                                        {conv.user.name}
                                                    </ThemedText>
                                                    <ThemedText
                                                        style={[
                                                            styles.timeText,
                                                            { color: hasUnread ? primaryColor : secondaryText },
                                                        ]}
                                                    >
                                                        {conv.time}
                                                    </ThemedText>
                                                </View>
                                                <View style={styles.convBottom}>
                                                    <ThemedText
                                                        style={[
                                                            styles.lastMsg,
                                                            { color: hasUnread ? textColor : secondaryText },
                                                            hasUnread && { fontWeight: '700' },
                                                        ]}
                                                        numberOfLines={1}
                                                    >
                                                        {conv.lastMessage}
                                                    </ThemedText>
                                                    {hasUnread && (
                                                        <View style={[styles.unreadBadge, { backgroundColor: primaryColor }]}>
                                                            <ThemedText style={styles.unreadText}>
                                                                {conv.unreadCount}
                                                            </ThemedText>
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })
                            )}
                        </ScrollView>
                    )}
                </View>

                {/* Right Column: Chat History & Input */}
                <View style={styles.rightColumn}>
                    {activeConvoId ? (
                        <KeyboardAvoidingView
                            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                            style={{ flex: 1 }}
                        >
                            {loadingMsgs ? (
                                <View style={styles.centerContainer}>
                                    <ActivityIndicator size="small" color={accentColor} />
                                </View>
                            ) : (
                                <ScrollView
                                    ref={scrollViewRef}
                                    style={styles.chatScroll}
                                    contentContainerStyle={styles.chatContent}
                                    onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                                >
                                    {messages.map((msg, index) => {
                                        const isMine = msg.sender_id === user?.id;
                                        const prevMsg = index > 0 ? messages[index - 1] : null;
                                        const showDateDivider = isDifferentDay(msg.created_at, prevMsg?.created_at);
                                        const { imageUrl, text, isStoryReply, hasImage, hasText } = parseMessageMedia(msg);
                                        const formattedTime = formatMessageTime(msg.created_at);
                                        const onlyEmoji = isSingleEmoji(text) && !hasImage && !isStoryReply;

                                        return (
                                            <React.Fragment key={msg.id}>
                                                {showDateDivider && (
                                                    <View style={styles.dateDividerWrap}>
                                                        <View
                                                            style={[
                                                                styles.dateDividerPill,
                                                                {
                                                                    backgroundColor: isDark ? '#1C1C24' : '#EAEBF2',
                                                                },
                                                            ]}
                                                        >
                                                            <ThemedText style={[styles.dateDividerText, { color: secondaryText }]}>
                                                                {formatMessageDateDivider(msg.created_at)}
                                                            </ThemedText>
                                                        </View>
                                                    </View>
                                                )}

                                                <View
                                                    style={[
                                                        styles.msgWrapper,
                                                        isMine ? styles.myMsg : styles.otherMsg,
                                                    ]}
                                                >
                                                    {onlyEmoji ? (
                                                        <ThemedText style={styles.emojiText}>{text}</ThemedText>
                                                    ) : isStoryReply ? (
                                                        <View
                                                            style={[
                                                                styles.storyReplyBubble,
                                                                isMine
                                                                    ? [
                                                                          styles.myBubble,
                                                                          {
                                                                              backgroundColor: isDark ? '#1E1E26' : '#0F172A',
                                                                              borderColor: isDark ? '#2C2C38' : '#1E293B',
                                                                          },
                                                                      ]
                                                                    : [
                                                                          styles.otherBubble,
                                                                          {
                                                                              backgroundColor: isDark ? '#16161D' : '#F1F2F6',
                                                                              borderColor: isDark ? '#262630' : '#E2E4EC',
                                                                          },
                                                                      ],
                                                            ]}
                                                        >
                                                            <View style={styles.storyReplyHeader}>
                                                                <IconSymbol
                                                                    name="sparkles"
                                                                    size={12}
                                                                    color={isMine ? '#FF9F0A' : primaryColor}
                                                                />
                                                                <ThemedText
                                                                    style={[
                                                                        styles.storyReplyHeaderText,
                                                                        { color: isMine ? 'rgba(255,255,255,0.85)' : secondaryText },
                                                                    ]}
                                                                >
                                                                    {isMine ? 'Replied to story' : 'Story Reply'}
                                                                </ThemedText>
                                                            </View>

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

                                                            {hasText ? (
                                                                <ThemedText
                                                                    style={[
                                                                        styles.bubbleText,
                                                                        styles.storyReplyMsgText,
                                                                        { color: isMine ? '#FFF' : textColor },
                                                                    ]}
                                                                >
                                                                    {text}
                                                                </ThemedText>
                                                            ) : null}

                                                            <ThemedText
                                                                style={[
                                                                    styles.bubbleTime,
                                                                    { color: isMine ? 'rgba(255,255,255,0.6)' : secondaryText },
                                                                ]}
                                                            >
                                                                {formattedTime}
                                                            </ThemedText>
                                                        </View>
                                                    ) : (
                                                        <View
                                                            style={[
                                                                styles.bubble,
                                                                hasImage && styles.bubbleWithImage,
                                                                isMine
                                                                    ? [
                                                                          styles.myBubble,
                                                                          {
                                                                              backgroundColor: isDark ? '#1E1E26' : '#0F172A',
                                                                              borderColor: isDark ? '#2C2C38' : '#1E293B',
                                                                          },
                                                                      ]
                                                                    : [
                                                                          styles.otherBubble,
                                                                          {
                                                                              backgroundColor: isDark ? '#16161D' : '#F1F2F6',
                                                                              borderColor: isDark ? '#262630' : '#E2E4EC',
                                                                          },
                                                                      ],
                                                            ]}
                                                        >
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

                                                            {hasText && (
                                                                <View style={[styles.bubbleTextWrap, hasImage && styles.captionText]}>
                                                                    <ThemedText
                                                                        style={[
                                                                            styles.bubbleText,
                                                                            { color: isMine ? '#FFF' : textColor },
                                                                        ]}
                                                                    >
                                                                        {text}
                                                                    </ThemedText>
                                                                    <ThemedText
                                                                        style={[
                                                                            styles.bubbleTime,
                                                                            { color: isMine ? 'rgba(255,255,255,0.6)' : secondaryText },
                                                                        ]}
                                                                    >
                                                                        {formattedTime}
                                                                    </ThemedText>
                                                                </View>
                                                            )}
                                                        </View>
                                                    )}
                                                </View>
                                            </React.Fragment>
                                        );
                                    })}
                                </ScrollView>
                            )}

                            {/* Image Attachment Preview */}
                            {selectedImage && (
                                <View
                                    style={[
                                        styles.previewStrip,
                                        {
                                            backgroundColor: isDark ? '#16161D' : '#F8F9FA',
                                            borderTopColor: isDark ? '#26262C' : '#E5E7EB',
                                        },
                                    ]}
                                >
                                    <Image source={{ uri: selectedImage }} style={styles.previewThumb} />
                                    <View style={styles.previewMeta}>
                                        <ThemedText style={styles.previewTitle}>Photo Attached</ThemedText>
                                        <ThemedText style={[styles.previewSub, { color: secondaryText }]}>
                                            Press enter to send
                                        </ThemedText>
                                    </View>
                                    <TouchableOpacity style={styles.removeBtn} onPress={() => setSelectedImage(null)}>
                                        <IconSymbol name="xmark.circle.fill" size={20} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Composer Bar */}
                            <View
                                style={[
                                    styles.inputBar,
                                    {
                                        borderTopColor: isDark ? '#222228' : '#ECECF2',
                                        backgroundColor: isDark ? '#111115' : '#FFFFFF',
                                    },
                                ]}
                            >
                                <TouchableOpacity
                                    style={[
                                        styles.attachBtn,
                                        {
                                            backgroundColor: isDark ? '#1B1B22' : '#F1F2F6',
                                            borderColor: isDark ? '#2C2C36' : '#E2E4EC',
                                        },
                                    ]}
                                    onPress={pickImage}
                                    disabled={isUploading}
                                    activeOpacity={0.7}
                                >
                                    <IconSymbol name="plus" size={17} color={textColor} />
                                </TouchableOpacity>

                                <TextInput
                                    style={[
                                        styles.input,
                                        {
                                            color: textColor,
                                            backgroundColor: isDark ? '#16161D' : '#F4F5F8',
                                            borderColor: isDark ? '#262630' : '#E5E7EB',
                                        },
                                    ]}
                                    placeholder={selectedImage ? 'Add caption...' : 'Message...'}
                                    placeholderTextColor={secondaryText}
                                    value={messageText}
                                    onChangeText={setMessageText}
                                    onSubmitEditing={() => handleSend()}
                                    editable={!isUploading}
                                />

                                <TouchableOpacity
                                    onPress={() => handleSend()}
                                    disabled={isUploading || (!messageText.trim() && !selectedImage)}
                                    style={[
                                        styles.sendBtn,
                                        (messageText.trim() || selectedImage) && {
                                            backgroundColor: isDark ? '#FFFFFF' : '#000000',
                                        },
                                    ]}
                                    activeOpacity={0.75}
                                >
                                    {isUploading ? (
                                        <ActivityIndicator size="small" color={primaryColor} />
                                    ) : (
                                        <IconSymbol
                                            name="paperplane.fill"
                                            size={15}
                                            color={
                                                messageText.trim() || selectedImage
                                                    ? isDark
                                                        ? '#000000'
                                                        : '#FFFFFF'
                                                    : secondaryText
                                            }
                                        />
                                    )}
                                </TouchableOpacity>
                            </View>
                        </KeyboardAvoidingView>
                    ) : (
                        <View style={styles.placeholder}>
                            <IconSymbol name="chatbubble.2.fill" size={44} color={borderColor} />
                            <ThemedText style={[styles.placeholderTitle, { color: textColor }]}>
                                Your Messages
                            </ThemedText>
                            <ThemedText style={[styles.placeholderSub, { color: secondaryText }]}>
                                Select a conversation from the left to start chatting with your gym buddies.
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
        paddingHorizontal: 18,
        paddingVertical: 11,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        borderWidth: 1,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 6,
        zIndex: 1000,
    },
    tabText: {
        color: '#FFF',
        fontWeight: '700',
        fontSize: 13.5,
    },
    tabBadge: {
        backgroundColor: '#FF5E3A',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    tabBadgeText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: '800',
    },
    tray: {
        position: 'absolute',
        bottom: 0,
        right: 40,
        width: 780,
        height: 520,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
        elevation: 12,
        zIndex: 1000,
        overflow: 'hidden',
    },
    header: {
        flexDirection: 'row',
        height: 54,
        borderBottomWidth: 1,
    },
    headerLeft: {
        width: 270,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 8,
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
    recipientName: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    recipientStatus: {
        fontSize: 10.5,
        fontWeight: '600',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '800',
    },
    headerUnreadPill: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 10,
    },
    headerUnreadPillText: {
        color: '#FFF',
        fontSize: 10.5,
        fontWeight: '800',
    },
    headerSub: {
        fontSize: 13,
        fontWeight: '500',
    },
    closeBtn: {
        padding: 6,
        borderRadius: 14,
    },
    content: {
        flex: 1,
        flexDirection: 'row',
    },
    leftColumn: {
        width: 270,
        borderRightWidth: 1,
    },
    rightColumn: {
        flex: 1,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    convItem: {
        flexDirection: 'row',
        paddingHorizontal: 14,
        paddingVertical: 11,
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: 10,
    },
    convDetails: {
        flex: 1,
    },
    convTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    convBottom: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    userName: {
        fontSize: 13.5,
        fontWeight: '700',
        flex: 1,
        marginRight: 6,
    },
    timeText: {
        fontSize: 10.5,
        fontWeight: '500',
    },
    lastMsg: {
        fontSize: 12,
        flex: 1,
        marginRight: 6,
    },
    unreadBadge: {
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 5,
    },
    unreadText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '800',
    },
    chatScroll: {
        flex: 1,
    },
    chatContent: {
        padding: 14,
        gap: 8,
    },
    dateDividerWrap: {
        alignItems: 'center',
        marginVertical: 10,
    },
    dateDividerPill: {
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 10,
    },
    dateDividerText: {
        fontSize: 10.5,
        fontWeight: '600',
    },
    msgWrapper: {
        maxWidth: '82%',
    },
    myMsg: {
        alignSelf: 'flex-end',
    },
    otherMsg: {
        alignSelf: 'flex-start',
    },
    emojiText: {
        fontSize: 30,
        lineHeight: 38,
    },
    bubble: {
        paddingHorizontal: 13,
        paddingVertical: 8,
        borderRadius: 16,
        borderWidth: 1,
    },
    myBubble: {
        borderBottomRightRadius: 4,
    },
    otherBubble: {
        borderBottomLeftRadius: 4,
    },
    bubbleWithImage: {
        paddingHorizontal: 0,
        paddingVertical: 0,
        overflow: 'hidden',
    },
    bubbleTextWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: 6,
    },
    imageWrapper: {
        overflow: 'hidden',
        borderRadius: 15,
    },
    messageImage: {
        width: 220,
        height: 180,
    },
    bubbleText: {
        fontSize: 13.5,
        lineHeight: 19,
        flexShrink: 1,
    },
    bubbleTime: {
        fontSize: 9.5,
        fontWeight: '500',
        marginTop: 2,
        marginLeft: 'auto',
    },
    storyReplyBubble: {
        padding: 9,
        borderRadius: 16,
        width: 210,
        maxWidth: '100%',
        borderWidth: 1,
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
        letterSpacing: 0.3,
    },
    storyCardContainer: {
        width: '100%',
        height: 150,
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
        backgroundColor: 'rgba(0,0,0,0.68)',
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
    },
    captionText: {
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    previewStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderTopWidth: 1,
        gap: 10,
    },
    previewThumb: {
        width: 38,
        height: 38,
        borderRadius: 8,
    },
    previewMeta: {
        flex: 1,
    },
    previewTitle: {
        fontSize: 12,
        fontWeight: '700',
    },
    previewSub: {
        fontSize: 10,
        marginTop: 1,
    },
    removeBtn: {
        padding: 4,
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderTopWidth: 1,
        gap: 8,
    },
    attachBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        flex: 1,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        paddingHorizontal: 12,
        fontSize: 13,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    sendBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 28,
    },
    placeholderTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginTop: 14,
    },
    placeholderSub: {
        fontSize: 12.5,
        textAlign: 'center',
        lineHeight: 18,
        marginTop: 6,
        maxWidth: 240,
    },
});
