import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { parseMessageMedia } from '@/services/message.service';
import { formatMessageDateDivider, formatMessageTime } from '@/utils/date';
import { ActionItem, PostActionMenu } from '@/widgets/feed/post-action-menu';
import * as Haptics from 'expo-haptics';
import React, { useRef } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatDetailPage } from './useChatDetailPage';

const QUICK_REACTIONS = ['💪', '🔥', '⚡', '👊', '💯', '🏋️', '🏆', '👏', '❤️', '🙌'];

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

export function ChatDetailPage() {
    const isDark = useColorScheme() === 'dark';
    const {
        partnerId,
        recipient,
        messages,
        message,
        setMessage,
        selectedImage,
        clearSelectedImage,
        isUploading,
        isAttachMenuOpen,
        setAttachMenuOpen,
        handleAttachPress,
        pickImageFromLibrary,
        takePhotoWithCamera,
        handleSend,
        sendQuickReaction,
        navigateToProfile,
        userId,
        viewerImage,
        setViewerImage,
        handleBack,
        loading,
    } = useChatDetailPage();

    const insets = useSafeAreaInsets();
    const scrollViewRef = useRef<any>(null);

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const canSend = Boolean(message.trim() || selectedImage);

    const onSendPress = () => {
        if (!canSend || isUploading) return;
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        handleSend();
    };

    const onQuickReactionPress = (emoji: string) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        sendQuickReaction(emoji);
    };

    const attachActions: ActionItem[] = [
        {
            label: 'Take Photo',
            icon: 'camera.fill',
            onPress: takePhotoWithCamera,
        },
        {
            label: 'Choose from Library',
            icon: 'photo.on.rectangle.angled',
            onPress: pickImageFromLibrary,
        },
    ];

    return (
        <ThemedView style={[styles.container, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
            {/* Sleek Modern Header */}
            <View
                style={[
                    styles.header,
                    {
                        paddingTop: Math.max(insets.top + 6, 14),
                        borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                        backgroundColor: isDark ? '#08080A' : '#FAFAFC',
                    },
                ]}
            >
                <TouchableOpacity
                    onPress={handleBack}
                    style={[
                        styles.backButton,
                        {
                            backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                            borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                        },
                    ]}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel="Back to messages"
                    accessibilityRole="button"
                >
                    <IconSymbol name="chevron.left" size={20} color={textColor} />
                </TouchableOpacity>

                {/* Recipient Profile Info - Tappable to open user profile */}
                <TouchableOpacity
                    style={styles.headerProfileBtn}
                    onPress={navigateToProfile}
                    activeOpacity={0.75}
                    accessibilityLabel={`View ${recipient.name}'s profile`}
                    accessibilityRole="button"
                >
                    <View style={styles.headerAvatarWrap}>
                        <Avatar
                            uri={recipient.avatar}
                            name={recipient.name}
                            size={40}
                        />
                        {recipient.isOnline && (
                            <View
                                style={[
                                    styles.headerOnlineDot,
                                    { borderColor: isDark ? '#08080A' : '#FAFAFC' },
                                ]}
                            />
                        )}
                    </View>

                    <View style={styles.headerMeta}>
                        <View style={styles.headerNameRow}>
                            <ThemedText style={styles.headerName} numberOfLines={1}>
                                {recipient.name}
                            </ThemedText>
                        </View>

                    </View>
                </TouchableOpacity>

                {/* Header Right Action (View Profile) */}
                <TouchableOpacity
                    onPress={navigateToProfile}
                    style={[
                        styles.headerProfileIconBtn,
                        {
                            backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                            borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                        },
                    ]}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel="View profile"
                    accessibilityRole="button"
                >
                    <IconSymbol name="person.fill" size={18} color={secondaryText} />
                </TouchableOpacity>
            </View>

            {/* Main Chat Flow */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <ScrollView
                    ref={scrollViewRef}
                    contentContainerStyle={[
                        styles.scrollContent,
                        messages.length === 0 && styles.emptyScrollContent,
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                >
                    {loading ? (
                        <View style={styles.chatLoadingContainer}>
                            <ActivityIndicator size="small" color={accentColor} />
                            <ThemedText style={[styles.chatLoadingText, { color: secondaryText }]}>
                                Loading messages...
                            </ThemedText>
                        </View>
                    ) : messages.length === 0 ? (
                        <View style={styles.emptyChatPrompt}>
                            <View
                                style={[
                                    styles.emptyPromptIconWrap,
                                    { backgroundColor: isDark ? '#16161E' : '#F0F2F8' },
                                ]}
                            >
                                <IconSymbol name="dumbbell.fill" size={32} color={primaryColor} />
                            </View>
                            <ThemedText style={styles.emptyPromptTitle}>
                                Start a Conversation
                            </ThemedText>
                            <ThemedText style={[styles.emptyPromptSub, { color: secondaryText }]}>
                                Say hello, share workout routines, or challenge each other!
                            </ThemedText>
                            <View style={styles.quickStartWrap}>
                                <TouchableOpacity
                                    style={[
                                        styles.quickStartBtn,
                                        {
                                            backgroundColor: isDark ? '#1E1E26' : '#FFFFFF',
                                            borderColor: isDark ? '#2E2E38' : '#E5E7EB',
                                        },
                                    ]}
                                    onPress={() => onQuickReactionPress('💪 Ready to crush a workout today?')}
                                    activeOpacity={0.8}
                                >
                                    <ThemedText style={styles.quickStartText}>
                                        💪 Ready to crush a workout today?
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ) : (
                        messages.map((msg, index) => {
                            const isMine = msg.sender_id === userId;
                            const prevMsg = index > 0 ? messages[index - 1] : null;
                            const nextMsg = index < messages.length - 1 ? messages[index + 1] : null;
                            const showDateDivider = isDifferentDay(msg.created_at, prevMsg?.created_at);
                            const isConsecutiveWithPrev = prevMsg?.sender_id === msg.sender_id && !showDateDivider;
                            const isConsecutiveWithNext = nextMsg?.sender_id === msg.sender_id && !isDifferentDay(nextMsg?.created_at, msg.created_at);

                            const { imageUrl, text, isStoryReply, hasImage, hasText } = parseMessageMedia(msg);
                            const formattedTime = formatMessageTime(msg.created_at);
                            const onlyEmoji = isSingleEmoji(text) && !hasImage && !isStoryReply;

                            return (
                                <React.Fragment key={msg.id}>
                                    {showDateDivider && (
                                        <View style={styles.dateDividerWrapper}>
                                            <View
                                                style={[
                                                    styles.dateDividerPill,
                                                    {
                                                        backgroundColor: isDark ? '#16161C' : '#EFEFF4',
                                                        borderColor: isDark ? '#282832' : 'transparent',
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
                                            styles.messageWrapper,
                                            isMine ? styles.myMsgWrapper : styles.otherMsgWrapper,
                                            isConsecutiveWithPrev && { marginTop: 3 },
                                            !isConsecutiveWithPrev && { marginTop: 10 },
                                        ]}
                                    >
                                        {/* Single/Double Emoji Big Render */}
                                        {onlyEmoji ? (
                                            <View style={[styles.emojiOnlyWrap, isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                                                <ThemedText style={styles.bigEmojiText}>{text}</ThemedText>
                                                {formattedTime && (
                                                    <View style={styles.emojiTimeRow}>
                                                        <ThemedText style={[styles.metaTimeText, { color: secondaryText }]}>
                                                            {formattedTime}
                                                        </ThemedText>
                                                        {isMine && (
                                                            <IconSymbol
                                                                name={msg.is_read ? 'checkmark.circle.fill' : 'checkmark'}
                                                                size={11}
                                                                color={msg.is_read ? '#10B981' : secondaryText}
                                                                style={{ marginLeft: 3 }}
                                                            />
                                                        )}
                                                    </View>
                                                )}
                                            </View>
                                        ) : isStoryReply ? (
                                            /* Story Reply Bubble */
                                            <View
                                                style={[
                                                    styles.storyReplyBubble,
                                                    isMine
                                                        ? [
                                                            styles.myBubble,
                                                            {
                                                                backgroundColor: isDark ? '#1C1C22' : '#0F172A',
                                                                borderColor: isDark ? '#2C2C36' : '#1E293B',
                                                            },
                                                        ]
                                                        : [
                                                            styles.otherBubble,
                                                            {
                                                                backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                                                borderColor: isDark ? '#24242C' : '#E6E7EB',
                                                            },
                                                        ],
                                                ]}
                                            >
                                                <View style={styles.storyReplyHeader}>
                                                    <IconSymbol
                                                        name="sparkles"
                                                        size={13}
                                                        color={isMine ? '#FF9F0A' : primaryColor}
                                                    />
                                                    <ThemedText
                                                        style={[
                                                            styles.storyReplyHeaderText,
                                                            { color: isMine ? 'rgba(255,255,255,0.85)' : secondaryText },
                                                        ]}
                                                    >
                                                        {isMine ? 'Replied to their story' : 'Replied to your story'}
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
                                                            <IconSymbol name="play.circle.fill" size={11} color="#FFF" />
                                                            <ThemedText style={styles.storyBadgeText}>Story</ThemedText>
                                                        </View>
                                                    </TouchableOpacity>
                                                ) : null}

                                                {hasText && (
                                                    <ThemedText
                                                        style={[
                                                            styles.messageText,
                                                            styles.storyReplyMsgText,
                                                            isMine ? { color: '#FFFFFF' } : { color: textColor },
                                                        ]}
                                                    >
                                                        {text}
                                                    </ThemedText>
                                                )}

                                                <View style={styles.bubbleFooter}>
                                                    <ThemedText
                                                        style={[
                                                            styles.bubbleTime,
                                                            { color: isMine ? 'rgba(255,255,255,0.6)' : secondaryText },
                                                        ]}
                                                    >
                                                        {formattedTime}
                                                    </ThemedText>
                                                    {isMine && (
                                                        <IconSymbol
                                                            name={msg.is_read ? 'checkmark.circle.fill' : 'checkmark'}
                                                            size={11}
                                                            color={msg.is_read ? '#10B981' : 'rgba(255,255,255,0.6)'}
                                                            style={{ marginLeft: 3 }}
                                                        />
                                                    )}
                                                </View>
                                            </View>
                                        ) : (
                                            /* Standard Message Bubble */
                                            <View
                                                style={[
                                                    styles.bubble,
                                                    hasImage && styles.bubbleWithImage,
                                                    isMine
                                                        ? [
                                                            styles.myBubble,
                                                            {
                                                                backgroundColor: isDark ? '#1C1C22' : '#0F172A',
                                                                borderColor: isDark ? '#2C2C36' : '#1E293B',
                                                            },
                                                            isConsecutiveWithPrev && { borderTopRightRadius: 6 },
                                                            isConsecutiveWithNext && { borderBottomRightRadius: 6 },
                                                        ]
                                                        : [
                                                            styles.otherBubble,
                                                            {
                                                                backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                                                borderColor: isDark ? '#24242C' : '#E6E7EB',
                                                            },
                                                            isConsecutiveWithPrev && { borderTopLeftRadius: 6 },
                                                            isConsecutiveWithNext && { borderBottomLeftRadius: 6 },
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
                                                        {!hasText && formattedTime && (
                                                            <View style={styles.imageOverlayTime}>
                                                                <ThemedText style={styles.imageOverlayTimeText}>
                                                                    {formattedTime}
                                                                </ThemedText>
                                                                {isMine && (
                                                                    <IconSymbol
                                                                        name={msg.is_read ? 'checkmark.circle.fill' : 'checkmark'}
                                                                        size={11}
                                                                        color={msg.is_read ? '#10B981' : '#FFFFFF'}
                                                                        style={{ marginLeft: 3 }}
                                                                    />
                                                                )}
                                                            </View>
                                                        )}
                                                    </TouchableOpacity>
                                                ) : null}

                                                {hasText && (
                                                    <View style={[styles.textBubbleInner, hasImage && styles.captionInner]}>
                                                        <ThemedText
                                                            style={[
                                                                styles.messageText,
                                                                isMine ? { color: '#FFFFFF' } : { color: textColor },
                                                            ]}
                                                        >
                                                            {text}
                                                        </ThemedText>

                                                        <View style={styles.bubbleFooter}>
                                                            <ThemedText
                                                                style={[
                                                                    styles.bubbleTime,
                                                                    { color: isMine ? 'rgba(255,255,255,0.6)' : secondaryText },
                                                                ]}
                                                            >
                                                                {formattedTime}
                                                            </ThemedText>
                                                            {isMine && (
                                                                <IconSymbol
                                                                    name={msg.is_read ? 'checkmark.circle.fill' : 'checkmark'}
                                                                    size={11}
                                                                    color={msg.is_read ? '#10B981' : 'rgba(255,255,255,0.6)'}
                                                                    style={{ marginLeft: 3 }}
                                                                />
                                                            )}
                                                        </View>
                                                    </View>
                                                )}
                                            </View>
                                        )}
                                    </View>
                                </React.Fragment>
                            );
                        })
                    )}
                </ScrollView>

                {/* Selected Image Attachment Preview Bar */}
                {selectedImage && (
                    <View
                        style={[
                            styles.previewStrip,
                            {
                                backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                borderTopColor: isDark ? '#222228' : '#ECECF2',
                            },
                        ]}
                    >
                        <Image source={{ uri: selectedImage }} style={styles.previewThumb} />
                        <View style={styles.previewMeta}>
                            <ThemedText style={styles.previewTitle}>Photo Attached</ThemedText>
                            <ThemedText style={[styles.previewSub, { color: secondaryText }]}>
                                Add a caption and hit send
                            </ThemedText>
                        </View>
                        <TouchableOpacity
                            style={styles.removeBtn}
                            onPress={clearSelectedImage}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                        >
                            <IconSymbol name="xmark.circle.fill" size={22} color={secondaryText} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Quick Reaction Bar (When not actively typing multiline) */}
                {!message && !selectedImage && (
                    <View style={styles.quickReactionsDock}>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.quickReactionsScroll}
                        >
                            {QUICK_REACTIONS.map((emoji) => (
                                <TouchableOpacity
                                    key={emoji}
                                    style={[
                                        styles.quickReactionChip,
                                        {
                                            backgroundColor: isDark ? '#16161D' : '#F0F2F7',
                                            borderColor: isDark ? '#262630' : '#E2E4EC',
                                        },
                                    ]}
                                    onPress={() => onQuickReactionPress(emoji)}
                                    activeOpacity={0.7}
                                >
                                    <ThemedText style={styles.quickReactionEmoji}>{emoji}</ThemedText>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* Sleek Composer / Input Bar */}
                <View
                    style={[
                        styles.inputBar,
                        {
                            paddingBottom: Math.max(insets.bottom, 12),
                            borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                            backgroundColor: isDark ? '#08080A' : '#FAFAFC',
                        },
                    ]}
                >
                    <View style={styles.inputInner}>
                        {/* Attach Media Button */}
                        <TouchableOpacity
                            style={[
                                styles.attachBtn,
                                {
                                    backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                    borderColor: isDark ? '#2A2A30' : '#E5E7EB',
                                },
                            ]}
                            onPress={handleAttachPress}
                            disabled={isUploading}
                            activeOpacity={0.7}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessibilityLabel="Attach photo or camera"
                            accessibilityRole="button"
                        >
                            <IconSymbol name="plus" size={19} color={textColor} />
                        </TouchableOpacity>

                        {/* Text Input Box */}
                        <View
                            style={[
                                styles.inputBox,
                                {
                                    backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                    borderColor: isDark ? '#26262C' : '#E5E7EB',
                                },
                            ]}
                        >
                            <TextInput
                                style={[styles.textInput, { color: textColor }]}
                                placeholder={selectedImage ? 'Add a caption...' : 'Message...'}
                                placeholderTextColor={secondaryText}
                                value={message}
                                onChangeText={setMessage}
                                multiline
                                editable={!isUploading}
                            />

                            {/* Send Action */}
                            <TouchableOpacity
                                onPress={onSendPress}
                                disabled={isUploading || !canSend}
                                style={[
                                    styles.sendActionBtn,
                                    canSend && [
                                        styles.sendActionBtnActive,
                                        { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                                    ],
                                ]}
                                activeOpacity={0.8}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                accessibilityLabel="Send message"
                                accessibilityRole="button"
                            >
                                {isUploading ? (
                                    <ActivityIndicator size="small" color={primaryColor} />
                                ) : (
                                    <IconSymbol
                                        name="paperplane.fill"
                                        size={16}
                                        color={canSend ? (isDark ? '#000000' : '#FFFFFF') : secondaryText}
                                    />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* Fullscreen Image Viewer Modal */}
            <ImageViewerModal
                visible={!!viewerImage}
                images={viewerImage ? [viewerImage] : []}
                initialIndex={0}
                onClose={() => setViewerImage(null)}
            />

            {/* Themed Attachment Action Menu */}
            <PostActionMenu
                isVisible={isAttachMenuOpen}
                onClose={() => setAttachMenuOpen(false)}
                actions={attachActions}
            />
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
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    headerProfileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginHorizontal: 10,
        gap: 10,
    },
    headerAvatarWrap: {
        position: 'relative',
    },
    headerOnlineDot: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#10B981',
        borderWidth: 2,
    },
    headerMeta: {
        flex: 1,
    },
    headerNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerName: {
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    headerStatus: {
        fontSize: 11.5,
        fontWeight: '600',
        marginTop: 1,
    },
    headerProfileIconBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 16,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    emptyScrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
    },
    chatLoadingContainer: {
        paddingTop: 40,
        alignItems: 'center',
        gap: 10,
    },
    chatLoadingText: {
        fontSize: 13,
        fontWeight: '600',
    },
    emptyChatPrompt: {
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingVertical: 40,
    },
    emptyPromptIconWrap: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    emptyPromptTitle: {
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.3,
        marginBottom: 6,
    },
    emptyPromptSub: {
        fontSize: 13.5,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 20,
    },
    quickStartWrap: {
        width: '100%',
        alignItems: 'center',
    },
    quickStartBtn: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    quickStartText: {
        fontSize: 13,
        fontWeight: '700',
    },
    dateDividerWrapper: {
        alignItems: 'center',
        marginVertical: 14,
    },
    dateDividerPill: {
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    dateDividerText: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    messageWrapper: {
        maxWidth: '82%',
    },
    myMsgWrapper: {
        alignSelf: 'flex-end',
        alignItems: 'flex-end',
    },
    otherMsgWrapper: {
        alignSelf: 'flex-start',
        alignItems: 'flex-start',
    },
    emojiOnlyWrap: {
        paddingVertical: 4,
        paddingHorizontal: 4,
    },
    bigEmojiText: {
        fontSize: 34,
        lineHeight: 42,
    },
    emojiTimeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
    },
    metaTimeText: {
        fontSize: 10.5,
        fontWeight: '500',
    },
    bubble: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 18,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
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
    imageWrapper: {
        overflow: 'hidden',
        borderRadius: 17,
        position: 'relative',
    },
    messageImage: {
        width: 250,
        height: 250,
    },
    imageOverlayTime: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.65)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 10,
    },
    imageOverlayTimeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '600',
    },
    textBubbleInner: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        gap: 8,
    },
    captionInner: {
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    messageText: {
        fontSize: 14.5,
        lineHeight: 21,
        flexShrink: 1,
    },
    bubbleFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        marginLeft: 'auto',
        marginTop: 2,
    },
    bubbleTime: {
        fontSize: 10,
        fontWeight: '500',
    },
    storyReplyBubble: {
        padding: 10,
        borderRadius: 18,
        width: 220,
        maxWidth: '100%',
        borderWidth: 1,
    },
    storyReplyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        marginBottom: 8,
    },
    storyReplyHeaderText: {
        fontSize: 10.5,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    storyCardContainer: {
        width: '100%',
        height: 210,
        borderRadius: 12,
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
        bottom: 8,
        left: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(0,0,0,0.7)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 10,
    },
    storyBadgeText: {
        color: '#FFF',
        fontSize: 9.5,
        fontWeight: 'bold',
    },
    storyReplyMsgText: {
        marginTop: 8,
        paddingHorizontal: 2,
    },
    previewStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderTopWidth: 1,
        gap: 12,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    previewThumb: {
        width: 44,
        height: 44,
        borderRadius: 10,
    },
    previewMeta: {
        flex: 1,
    },
    previewTitle: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    previewSub: {
        fontSize: 11,
        marginTop: 1,
    },
    removeBtn: {
        padding: 4,
    },
    quickReactionsDock: {
        paddingVertical: 4,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    quickReactionsScroll: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 16,
        gap: 8,
    },
    quickReactionChip: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 16,
        borderWidth: 1,
    },
    quickReactionEmoji: {
        fontSize: 16,
    },
    inputBar: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: 8,
    },
    inputInner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 10,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    attachBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    inputBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 14,
        paddingRight: 6,
        borderRadius: 24,
        borderWidth: 1,
        minHeight: 44,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
    },
    textInput: {
        flex: 1,
        fontSize: 14.5,
        maxHeight: 100,
        paddingVertical: 8,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    sendActionBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 6,
    },
    sendActionBtnActive: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 2,
    },
});
