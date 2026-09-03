import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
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
import { parseMessageMedia } from '@/services/message.service';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatDetailPage } from './useChatDetailPage';

export function ChatDetailPage() {
    const isDark = useColorScheme() === 'dark';
    const {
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
        userId,
        viewerImage,
        setViewerImage,
        handleBack,
    } = useChatDetailPage();

    const insets = useSafeAreaInsets();
    const scrollViewRef = useRef<ScrollView>(null);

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
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        handleSend();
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
        <ThemedView style={[styles.container, { backgroundColor: isDark ? '#000000' : '#FFFFFF' }]}>
            {/* Header */}
            <View
                style={[
                    styles.header,
                    {
                        paddingTop: insets.top + 6,
                        borderBottomColor: borderColor,
                        backgroundColor: isDark ? '#000000' : '#FFFFFF',
                    },
                ]}
            >
                <TouchableOpacity
                    onPress={handleBack}
                    style={[styles.backButton, { backgroundColor: cardColor, borderColor }]}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <IconSymbol name="chevron.left" size={20} color={textColor} />
                </TouchableOpacity>

                <View style={styles.headerTitleContainer}>
                    <View style={styles.headerAvatarWrap}>
                        <Avatar
                            uri={recipient.avatar}
                            name={recipient.name}
                            size={38}
                        />
                        {recipient.isOnline && (
                            <View style={[styles.headerOnlineDot, { borderColor: isDark ? '#000000' : '#FFFFFF' }]} />
                        )}
                    </View>
                    <View style={styles.headerMeta}>
                        <ThemedText style={styles.headerName} numberOfLines={1}>
                            {recipient.name}
                        </ThemedText>
                        <ThemedText
                            style={[
                                styles.headerStatus,
                                { color: recipient.isOnline ? '#30D158' : secondaryText },
                            ]}
                        >
                            {recipient.isOnline ? 'Active now' : 'Offline'}
                        </ThemedText>
                    </View>
                </View>
            </View>


            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <ScrollView
                    ref={scrollViewRef}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                >
                    {messages.map((msg) => {
                        const isMine = msg.sender_id === userId;
                        const { imageUrl, text, isStoryReply, hasImage, hasText } = parseMessageMedia(msg);

                        return (
                            <View
                                key={msg.id}
                                style={[
                                    styles.messageWrapper,
                                    isMine ? styles.myMsgWrapper : styles.otherMsgWrapper
                                ]}
                            >
                                {isStoryReply ? (
                                    <View
                                        style={[
                                            styles.storyReplyBubble,
                                            isMine ?
                                                { backgroundColor: primaryColor } :
                                                { backgroundColor: cardColor, borderColor, borderWidth: 1 }
                                        ]}
                                    >
                                        {/* Story Header Label */}
                                        <View style={styles.storyReplyHeader}>
                                            <IconSymbol
                                                name="sparkles"
                                                size={13}
                                                color={isMine ? 'rgba(255,255,255,0.9)' : primaryColor}
                                            />
                                            <ThemedText style={[
                                                styles.storyReplyHeaderText,
                                                { color: isMine ? 'rgba(255,255,255,0.85)' : secondaryText }
                                            ]}>
                                                {isMine ? 'Replied to their story' : 'Replied to your story'}
                                            </ThemedText>
                                        </View>

                                        {/* Story Thumbnail (9:16 Aspect Preview) */}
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

                                        {/* Reply Message Text */}
                                        {hasText ? (
                                            <ThemedText
                                                style={[
                                                    styles.messageText,
                                                    styles.storyReplyMsgText,
                                                    isMine ? { color: '#FFF' } : { color: textColor }
                                                ]}
                                            >
                                                {text}
                                            </ThemedText>
                                        ) : null}
                                    </View>
                                ) : (
                                    <View
                                        style={[
                                            styles.bubble,
                                            hasImage ? styles.bubbleWithImage : null,
                                            isMine ?
                                                { backgroundColor: primaryColor } :
                                                { backgroundColor: cardColor, borderColor }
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

                                        {hasText ? (
                                            <ThemedText
                                                style={[
                                                    styles.messageText,
                                                    hasImage ? styles.captionText : null,
                                                    isMine ? { color: '#FFF' } : { color: textColor }
                                                ]}
                                            >
                                                {text}
                                            </ThemedText>
                                        ) : null}
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>

                {/* Selected Image Attachment Preview */}
                {selectedImage && (
                    <View style={[styles.previewStrip, { backgroundColor: cardColor, borderColor }]}>
                        <Image source={{ uri: selectedImage }} style={styles.previewThumb} />
                        <View style={styles.previewMeta}>
                            <ThemedText style={styles.previewTitle}>Photo Attached</ThemedText>
                            <ThemedText style={[styles.previewSub, { color: secondaryText }]}>
                                Add a caption or tap send
                            </ThemedText>
                        </View>
                        <TouchableOpacity style={styles.removeBtn} onPress={clearSelectedImage}>
                            <IconSymbol name="xmark.circle.fill" size={22} color={secondaryText} />
                        </TouchableOpacity>
                    </View>
                )}

                {/* Input Bar */}
                <View
                    style={[
                        styles.inputBar,
                        {
                            paddingBottom: Math.max(insets.bottom, 12),
                            borderTopColor: borderColor,
                            backgroundColor: isDark ? '#000000' : '#FFFFFF',
                        },
                    ]}
                >
                    <View style={styles.inputInner}>
                        <TouchableOpacity
                            style={[styles.attachBtn, { backgroundColor: cardColor, borderColor }]}
                            onPress={handleAttachPress}
                            disabled={isUploading}
                            activeOpacity={0.7}
                        >
                            <IconSymbol name="plus" size={18} color={textColor} />
                        </TouchableOpacity>

                        <View style={[styles.inputBox, { backgroundColor: cardColor, borderColor }]}>
                            <TextInput
                                style={[styles.searchInput, { color: textColor }]}
                                placeholder={selectedImage ? 'Add a caption...' : 'Type a message...'}
                                placeholderTextColor={secondaryText}
                                value={message}
                                onChangeText={setMessage}
                                multiline
                                editable={!isUploading}
                            />
                            <TouchableOpacity
                                onPress={onSendPress}
                                disabled={isUploading || !canSend}
                                style={[
                                    styles.sendActionBtn,
                                    canSend && { backgroundColor: primaryColor },
                                ]}
                                activeOpacity={0.8}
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

            {/* Custom Themed Attachment Action Menu */}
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
        paddingHorizontal: 16,
        paddingBottom: 10,
        borderBottomWidth: 1,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    backButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    headerTitleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },
    headerAvatarWrap: {
        position: 'relative',
    },
    headerOnlineDot: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 11,
        height: 11,
        borderRadius: 5.5,
        backgroundColor: '#30D158',
        borderWidth: 2,
    },
    headerMeta: {
        flex: 1,
    },
    headerName: {
        fontSize: 15.5,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    headerStatus: {
        fontSize: 11.5,
        fontWeight: '600',
        marginTop: 1,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingVertical: 16,
        gap: 14,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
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
    },
    bubble: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    bubbleWithImage: {
        paddingHorizontal: 0,
        paddingVertical: 0,
        overflow: 'hidden',
    },
    imageWrapper: {
        overflow: 'hidden',
        borderRadius: 16,
    },
    messageImage: {
        width: 240,
        height: 240,
    },
    captionText: {
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    messageText: {
        fontSize: 14.5,
        lineHeight: 21,
    },
    storyReplyBubble: {
        padding: 10,
        borderRadius: 20,
        width: 220,
        maxWidth: '100%',
    },
    storyReplyHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        marginBottom: 8,
    },
    storyReplyHeaderText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    storyCardContainer: {
        width: '100%',
        height: 220,
        borderRadius: 14,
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
        backgroundColor: 'rgba(0,0,0,0.68)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    storyBadgeText: {
        color: '#FFF',
        fontSize: 10,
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
        paddingVertical: 10,
        borderTopWidth: 1,
        gap: 12,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    previewThumb: {
        width: 48,
        height: 48,
        borderRadius: 10,
    },
    previewMeta: {
        flex: 1,
    },
    previewTitle: {
        fontSize: 13,
        fontWeight: '700',
    },
    previewSub: {
        fontSize: 11,
        marginTop: 2,
    },
    removeBtn: {
        padding: 4,
    },
    inputBar: {
        borderTopWidth: 1,
        paddingTop: 10,
    },
    inputInner: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 10,
        maxWidth: 520,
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
    },
    inputBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 16,
        paddingRight: 6,
        borderRadius: 24,
        borderWidth: 1,
        minHeight: 44,
    },
    searchInput: {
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
});

