import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useRef } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatDetailPage } from './useChatDetailPage';

export function ChatDetailPage() {
    const {
        recipient,
        messages,
        message,
        setMessage,
        handleSend,
        userId,
        handleBack,
    } = useChatDetailPage();

    const insets = useSafeAreaInsets();
    const scrollViewRef = useRef<ScrollView>(null);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <IconSymbol name="chevron.left" size={24} color={textColor} />
                </TouchableOpacity>

                <View style={styles.headerTitleContainer}>
                    <View style={styles.avatarWrapper}>
                        {recipient.avatar ? (
                            <Image source={{ uri: recipient.avatar }} style={styles.headerAvatar} />
                        ) : (
                            <View style={[styles.headerAvatar, { backgroundColor: primaryColor, alignItems: 'center', justifyContent: 'center' }]}>
                                <ThemedText style={{ color: '#FFF', fontWeight: 'bold' }}>
                                    {(recipient.name || 'U')[0].toUpperCase()}
                                </ThemedText>
                            </View>
                        )}
                        {recipient.isOnline && (
                            <View style={[styles.onlineDot, { borderColor: backgroundColor }]} />
                        )}
                    </View>
                    <View>
                        <ThemedText style={styles.headerName}>{recipient.name}</ThemedText>
                        <ThemedText style={[styles.headerStatus, { color: recipient.isOnline ? '#12B76A' : secondaryText }]}>
                            {recipient.isOnline ? 'Online' : 'Offline'}
                        </ThemedText>
                    </View>
                </View>

                <TouchableOpacity style={styles.headerActions}>
                    <IconSymbol name="phone.fill" size={20} color={primaryColor} />
                </TouchableOpacity>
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
                        return (
                            <View
                                key={msg.id}
                                style={[
                                    styles.messageWrapper,
                                    isMine ? styles.myMsgWrapper : styles.otherMsgWrapper
                                ]}
                            >
                                <View
                                    style={[
                                        styles.bubble,
                                        isMine ?
                                            { backgroundColor: primaryColor } :
                                            { backgroundColor: cardColor, borderColor }
                                    ]}
                                >
                                    <ThemedText
                                        style={[
                                            styles.messageText,
                                            isMine ? { color: '#FFF' } : { color: textColor }
                                        ]}
                                    >
                                        {msg.content}
                                    </ThemedText>
                                </View>
                            </View>
                        );
                    })}
                </ScrollView>

                {/* Input Bar */}
                <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 16), borderTopColor: borderColor }]}>
                    <TouchableOpacity style={styles.attachBtn}>
                        <IconSymbol name="plus" size={24} color={secondaryText} />
                    </TouchableOpacity>

                    <View style={[styles.searchBar, { backgroundColor: cardColor, borderColor }]}>
                        <TextInput
                            style={[styles.searchInput, { color: textColor }]}
                            placeholder="Type a message..."
                            placeholderTextColor={secondaryText}
                            value={message}
                            onChangeText={setMessage}
                            multiline
                        />
                        <TouchableOpacity onPress={handleSend}>
                            <IconSymbol
                                name="paperplane.fill"
                                size={20}
                                color={message.trim() ? primaryColor : secondaryText}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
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
    avatarWrapper: {
        position: 'relative',
    },
    headerAvatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
    },
    onlineDot: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#12B76A',
        borderWidth: 2,
    },
    headerName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    headerStatus: {
        fontSize: 11,
    },
    headerActions: {
        width: 40,
        alignItems: 'flex-end',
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
    messageText: {
        fontSize: 15,
        lineHeight: 22,
    },
    timeText: {
        fontSize: 10,
        marginTop: 4,
        marginHorizontal: 8,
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
        width: 36,
        height: 36,
        borderRadius: 18,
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
