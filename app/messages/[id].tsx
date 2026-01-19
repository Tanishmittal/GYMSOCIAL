import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Message {
    id: string;
    text: string;
    senderId: string;
    time: string;
}

const MOCK_MESSAGES: Message[] = [
    { id: '1', text: 'Hey Marcus! Saw you at the gym today. That bench set was insane! 🔥', senderId: 'sarah', time: '10:30 AM' },
    { id: '2', text: 'Thanks Sarah! Felt good today. Going for a new PR next week.', senderId: 'me', time: '10:35 AM' },
    { id: '3', text: 'Definitely down for legs tomorrow! 🦵', senderId: 'sarah', time: '10:36 AM' },
    { id: '4', text: 'Sweet! What time are you thinking? I\'ll be there around 5pm.', senderId: 'me', time: '10:40 AM' },
];

export default function ChatScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const insets = useSafeAreaInsets();
    const scrollViewRef = useRef<ScrollView>(null);
    const [message, setMessage] = useState('');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // In a real app, fetch user data based on params.id
    const recipient = {
        name: 'Sarah Wilson',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
        isOnline: true
    };

    const handleSend = () => {
        if (!message.trim()) return;
        // In a real app, send message here
        setMessage('');
    };

    return (
        <ThemedView style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={24} color={textColor} />
                </TouchableOpacity>

                <View style={styles.headerTitleContainer}>
                    <View style={styles.avatarWrapper}>
                        <Image source={{ uri: recipient.avatar }} style={styles.headerAvatar} />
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
                    <Ionicons name="call-outline" size={20} color={primaryColor} />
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
                    {MOCK_MESSAGES.map((msg) => (
                        <View
                            key={msg.id}
                            style={[
                                styles.messageWrapper,
                                msg.senderId === 'me' ? styles.myMsgWrapper : styles.otherMsgWrapper
                            ]}
                        >
                            <View
                                style={[
                                    styles.bubble,
                                    msg.senderId === 'me' ?
                                        { backgroundColor: primaryColor } :
                                        { backgroundColor: cardColor, borderColor }
                                ]}
                            >
                                <ThemedText
                                    style={[
                                        styles.messageText,
                                        msg.senderId === 'me' ? { color: '#FFF' } : { color: textColor }
                                    ]}
                                >
                                    {msg.text}
                                </ThemedText>
                            </View>
                            <ThemedText style={[styles.timeText, { color: secondaryText }]}>{msg.time}</ThemedText>
                        </View>
                    ))}
                </ScrollView>

                {/* Input Bar */}
                <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, 16), borderTopColor: borderColor }]}>
                    <TouchableOpacity style={styles.attachBtn}>
                        <Ionicons name="add" size={24} color={secondaryText} />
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
                            <Ionicons
                                name="send"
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
