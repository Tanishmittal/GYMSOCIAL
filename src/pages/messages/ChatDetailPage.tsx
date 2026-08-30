import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ActionItem, PostActionMenu } from '@/widgets/feed/post-action-menu';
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
    View,
} from 'react-native';
import { parseMessageMedia } from '@/services/message.service';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatDetailPage } from './useChatDetailPage';

export function ChatDetailPage() {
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
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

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
        <ThemedView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={24} color={textColor} />
                </TouchableOpacity>

                <View style={styles.headerTitleContainer}>
                    <Avatar
                        uri={recipient.avatar}
                        name={recipient.name}
                        isOnline={recipient.isOnline}
                        size={40}
                    />
                    <View>
                        <ThemedText style={styles.headerName}>{recipient.name}</ThemedText>
                        <ThemedText style={[styles.headerStatus, { color: recipient.isOnline ? '#12B76A' : secondaryText }]}>
                            {recipient.isOnline ? 'Online' : 'Offline'}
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
                <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 16), borderTopColor: borderColor }]}>
                    <TouchableOpacity
                        style={[styles.attachBtn, { backgroundColor: cardColor }]}
                        onPress={handleAttachPress}
                        disabled={isUploading}
                    >
                        <IconSymbol name="plus" size={20} color={secondaryText} />
                    </TouchableOpacity>

                    <View style={[styles.searchBar, { backgroundColor: cardColor, borderColor }]}>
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
                            onPress={handleSend}
                            disabled={isUploading || (!message.trim() && !selectedImage)}
                        >
                            {isUploading ? (
                                <ActivityIndicator size="small" color={primaryColor} />
                            ) : (
                                <IconSymbol
                                    name="paperplane.fill"
                                    size={20}
                                    color={message.trim() || selectedImage ? primaryColor : secondaryText}
                                />
                            )}
                        </TouchableOpacity>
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
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 12,
        borderBottomWidth: 1,
    },
    backButton: {
        width: 40,
    },
    headerTitleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
    },
    headerName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    headerStatus: {
        fontSize: 11,
    },
    scrollContent: {
        padding: 20,
        gap: 16,
    },
    messageWrapper: {
        maxWidth: '80%',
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
        fontSize: 15,
        lineHeight: 22,
    },
    storyReplyBubble: {
        padding: 10,
        borderRadius: 18,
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
        backgroundColor: 'rgba(0,0,0,0.65)',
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
    },
    previewThumb: {
        width: 48,
        height: 48,
        borderRadius: 8,
    },
    previewMeta: {
        flex: 1,
    },
    previewTitle: {
        fontSize: 13,
        fontWeight: '600',
    },
    previewSub: {
        fontSize: 11,
        marginTop: 2,
    },
    removeBtn: {
        padding: 4,
    },
    inputBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
    },
    attachBtn: {
        marginRight: 10,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        borderRadius: 24,
        borderWidth: 1,
        minHeight: 44,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        maxHeight: 100,
        paddingVertical: 10,
    }
});
