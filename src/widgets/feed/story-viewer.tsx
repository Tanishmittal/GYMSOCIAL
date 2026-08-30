import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useAuth } from '@/services/auth-context';
import { MessageService } from '@/services/message.service';
import { Story } from '@/types';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    Dimensions,
    GestureResponderEvent,
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');
const STORY_DURATION = 5000; // 5 seconds per story

interface StoryViewerProps {
    isVisible: boolean;
    onClose: () => void;
    stories: Story[];
    initialIndex?: number;
}

export function StoryViewer({ isVisible, onClose, stories, initialIndex = 0 }: StoryViewerProps) {
    const insets = useSafeAreaInsets();
    const { user } = useAuth();
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [messageText, setMessageText] = useState('');
    const [sending, setSending] = useState(false);
    const [sentFeedback, setSentFeedback] = useState(false);

    const progress = useRef(new Animated.Value(0)).current;
    const isTypingRef = useRef(false);
    const pausedProgressRef = useRef(0);
    const animRef = useRef<Animated.CompositeAnimation | null>(null);

    const runProgress = (fromValue: number = 0) => {
        progress.setValue(fromValue);
        const remainingDuration = Math.max(500, STORY_DURATION * (1 - fromValue));
        animRef.current = Animated.timing(progress, {
            toValue: 1,
            duration: remainingDuration,
            useNativeDriver: false,
        });
        animRef.current.start(({ finished }) => {
            if (finished && !isTypingRef.current) {
                handleNext();
            }
        });
    };

    const pauseStory = () => {
        isTypingRef.current = true;
        if (animRef.current) {
            progress.stopAnimation((val) => {
                pausedProgressRef.current = val;
            });
        }
    };

    const resumeStory = () => {
        isTypingRef.current = false;
        runProgress(pausedProgressRef.current);
    };

    useEffect(() => {
        if (isVisible) {
            setCurrentIndex(initialIndex);
            pausedProgressRef.current = 0;
            isTypingRef.current = false;
            setMessageText('');
            setSentFeedback(false);
            runProgress(0);
        } else {
            progress.stopAnimation();
            progress.setValue(0);
        }
    }, [isVisible, initialIndex]);

    const handleNext = () => {
        if (currentIndex < stories.length - 1) {
            setCurrentIndex((prev) => prev + 1);
            pausedProgressRef.current = 0;
            setMessageText('');
            runProgress(0);
        } else {
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
            pausedProgressRef.current = 0;
            setMessageText('');
            runProgress(0);
        } else {
            onClose();
        }
    };

    const handlePress = (e: GestureResponderEvent) => {
        if (isTypingRef.current) {
            Keyboard.dismiss();
            resumeStory();
            return;
        }
        const x = e.nativeEvent.locationX;
        if (x < width / 3) {
            handlePrev();
        } else {
            handleNext();
        }
    };

    const handleSendMessage = async () => {
        const trimmed = messageText.trim();
        const currentStory = stories[currentIndex];
        if (!trimmed || sending || !user || !currentStory?.user?.id) return;

        setSending(true);
        try {
            const { error } = await MessageService.sendMessage(
                user.id,
                currentStory.user.id,
                trimmed,
                currentStory.imageUrl,
                'story_reply'
            );

            if (!error) {
                setMessageText('');
                Keyboard.dismiss();
                setSentFeedback(true);
                setTimeout(() => {
                    setSentFeedback(false);
                }, 2500);
                resumeStory();
            } else {
                console.error('Failed to send story reply message:', error);
            }
        } catch (err) {
            console.error('Error sending story reply:', err);
        } finally {
            setSending(false);
        }
    };

    if (!isVisible || stories.length === 0) return null;

    const currentStory = stories[currentIndex];
    const isOwnStory = Boolean(user && (currentStory.userId === user.id || currentStory.user.id === user.id));

    return (
        <Modal
            visible={isVisible}
            animationType="fade"
            transparent={false}
            onRequestClose={onClose}
        >
            <Pressable style={styles.container} onPress={handlePress}>
                {currentStory.imageUrl ? (
                    <Image
                        source={{ uri: currentStory.imageUrl }}
                        style={styles.storyImage}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={[styles.storyImage, styles.storyPlaceholder]} />
                )}

                {/* Toast message sent feedback */}
                {sentFeedback && (
                    <View style={[styles.toastContainer, { top: insets.top + 70 }]}>
                        <IconSymbol name="checkmark.circle.fill" size={18} color="#12B76A" />
                        <ThemedText style={styles.toastText}>Message sent!</ThemedText>
                    </View>
                )}

                {/* Overlays */}
                <View style={[styles.overlay, { paddingTop: insets.top + 10 }]}>
                    {/* Progress Bars */}
                    <View style={styles.progressRow}>
                        {stories.map((_, index) => (
                            <View key={index} style={styles.progressBackground}>
                                <Animated.View
                                    style={[
                                        styles.progressFill,
                                        {
                                            width: index === currentIndex
                                                ? progress.interpolate({
                                                    inputRange: [0, 1],
                                                    outputRange: ['0%', '100%']
                                                })
                                                : index < currentIndex ? '100%' : '0%'
                                        }
                                    ]}
                                />
                            </View>
                        ))}
                    </View>

                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.userInfo}>
                            <Avatar uri={currentStory.user.avatar} size={40} />
                            <View style={styles.userText}>
                                <ThemedText style={styles.userName}>{currentStory.user.name}</ThemedText>
                                <ThemedText style={styles.timeAgo}>{currentStory.timeAgo ?? 'Just now'}</ThemedText>
                            </View>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <IconSymbol name="xmark" size={24} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Bottom Bar: Working message box */}
                {!isOwnStory && (
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={styles.bottomBarContainer}
                    >
                        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    value={messageText}
                                    onChangeText={setMessageText}
                                    placeholder={`Send a message to ${currentStory.user.name.split(' ')[0]}...`}
                                    placeholderTextColor="rgba(255, 255, 255, 0.6)"
                                    style={styles.textInput}
                                    onFocus={pauseStory}
                                    onBlur={() => {
                                        if (!sending) resumeStory();
                                    }}
                                    returnKeyType="send"
                                    onSubmitEditing={handleSendMessage}
                                />
                                {messageText.trim().length > 0 && (
                                    <TouchableOpacity
                                        style={styles.sendButton}
                                        onPress={handleSendMessage}
                                        disabled={sending}
                                    >
                                        {sending ? (
                                            <ActivityIndicator size="small" color="#FFF" />
                                        ) : (
                                            <IconSymbol name="paperplane.fill" size={18} color="#FFF" />
                                        )}
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                )}
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    storyImage: {
        width: width,
        height: height,
    },
    storyPlaceholder: {
        backgroundColor: '#1a1a1a',
    },
    toastContainer: {
        position: 'absolute',
        alignSelf: 'center',
        zIndex: 99,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
    toastText: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '600',
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
    },
    progressRow: {
        flexDirection: 'row',
        gap: 4,
        marginBottom: 16,
    },
    progressBackground: {
        flex: 1,
        height: 2,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderRadius: 1,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#FFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userText: {
        marginLeft: 12,
    },
    userName: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    timeAgo: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 12,
    },
    closeButton: {
        padding: 8,
    },
    bottomBarContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
    },
    bottomBar: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.35)',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: Platform.OS === 'ios' ? 10 : 4,
    },
    textInput: {
        flex: 1,
        color: '#FFF',
        fontSize: 14,
        paddingRight: 8,
    },
    sendButton: {
        padding: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
