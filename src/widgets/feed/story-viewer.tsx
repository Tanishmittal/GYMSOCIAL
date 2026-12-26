import { MediaImage } from '@/elements/media-image';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useAuth } from '@/services/auth-context';
import { MessageService } from '@/services/message.service';
import { SocialService } from '@/services/social.service';
import { Story } from '@/types';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    useWindowDimensions,
    GestureResponderEvent,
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

const STORY_DURATION = 5000; // 5 seconds per story

interface StoryViewerProps {
    isVisible: boolean;
    onClose: () => void;
    stories: Story[];
    initialIndex?: number;
    onSeen?: (id: string) => void;
}

export function StoryViewer({ isVisible, onClose, stories, initialIndex = 0, onSeen }: StoryViewerProps) {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const { user } = useAuth();
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [messageText, setMessageText] = useState('');
    const [sending, setSending] = useState(false);
    const [sentFeedback, setSentFeedback] = useState(false);
    const [replyError, setReplyError] = useState(false);
    const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
    const [imageAttempt, setImageAttempt] = useState(0);
    const sendingRef = useRef(false);
    const holdingRef = useRef(false);

    const [progress] = useState(() => new Animated.Value(0));
    const isTypingRef = useRef(false);
    const pausedProgressRef = useRef(0);
    const animRef = useRef<Animated.CompositeAnimation | null>(null);

    const handleNext = useCallback(() => {
        if (sendingRef.current) return;
        if (currentIndex < stories.length - 1) {
            setImageStatus('loading');
            setReplyError(false);
            setCurrentIndex(currentIndex + 1);
            pausedProgressRef.current = 0;
            setMessageText('');
        } else {
            onClose();
        }
    }, [currentIndex, stories.length, onClose]);

    const runProgress = useCallback((fromValue: number = 0) => {
        if (imageStatus !== 'loaded' || sendingRef.current || holdingRef.current || isTypingRef.current) return;
        progress.setValue(fromValue);
        const remainingDuration = Math.max(500, STORY_DURATION * (1 - fromValue));
        animRef.current = Animated.timing(progress, {
            toValue: 1,
            duration: remainingDuration,
            useNativeDriver: false,
        });
        animRef.current.start(({ finished }) => {
            if (finished && !isTypingRef.current && !sendingRef.current && !holdingRef.current) {
                handleNext();
            }
        });
    }, [handleNext, imageStatus, progress]);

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

    const [previousStory, setPreviousStory] = useState({ isVisible, currentIndex, stories });
    if (previousStory.isVisible !== isVisible || previousStory.currentIndex !== currentIndex || previousStory.stories !== stories) {
        setPreviousStory({ isVisible, currentIndex, stories });
        if (isVisible) {
            setMessageText('');
            setSentFeedback(false);
        }
    }

    useEffect(() => {
        if (isVisible) {
            pausedProgressRef.current = 0;
            isTypingRef.current = false;
            const activeStory = stories[currentIndex];
            if (activeStory?.id) {
                SocialService.recordStoryView(activeStory.id);
            }
        }
        return () => progress.stopAnimation();
    }, [isVisible, currentIndex, stories, progress]);

    const startStory = useEffectEvent(() => runProgress(0));
    useEffect(() => {
        if (isVisible && imageStatus === 'loaded') startStory();
    }, [isVisible, imageStatus, currentIndex]);

    const handlePrev = () => {
        if (sendingRef.current) return;
        if (currentIndex > 0) {
            setImageStatus('loading');
            setReplyError(false);
            setCurrentIndex(currentIndex - 1);
            pausedProgressRef.current = 0;
            setMessageText('');
        }
    };

    const handlePress = (e: GestureResponderEvent) => {
        if (sendingRef.current) return;
        if (isTypingRef.current) {
            Keyboard.dismiss();
            if (!replyError) resumeStory();
            return;
        }
        const x = e.nativeEvent.pageX;
        if (x < width / 3) {
            handlePrev();
        } else {
            handleNext();
        }
    };

    const handleSendMessage = async () => {
        const trimmed = messageText.trim();
        const currentStory = stories[currentIndex];
        const recipientId = currentStory?.userId || currentStory?.user.id;
        if (!trimmed || sendingRef.current || !user || !recipientId || recipientId === user.id) return;

        sendingRef.current = true;
        setReplyError(false);
        pauseStory();
        setSending(true);
        try {
            const { error } = await MessageService.sendMessage(
                user.id,
                recipientId,
                trimmed,
                currentStory.imageUrl,
                'story_reply'
            );

            if (!error) {
                setMessageText('');
                Keyboard.dismiss();
                setSentFeedback(true);
                sendingRef.current = false;
                resumeStory();
            } else {
                setReplyError(true);
            }
        } catch {
            setReplyError(true);
        } finally {
            sendingRef.current = false;
            setSending(false);
        }
    };

    if (!isVisible || stories.length === 0) return null;

    const currentStory = stories[currentIndex];
    const authorKey = currentStory.userId || currentStory.user.id || currentStory.id;
    const isOwnStory = Boolean(user && (currentStory.userId === user.id || currentStory.user.id === user.id));
    const authorId = currentStory.userId || currentStory.user.id;

    const openAuthorProfile = () => {
        if (!authorId) return;
        progress.stopAnimation();
        Keyboard.dismiss();
        onClose();
        if (isOwnStory) {
            router.navigate('/(tabs)/profile');
        } else {
            router.push({ pathname: '/user/[id]', params: { id: authorId } });
        }
    };

    return (
        <Modal
            visible={isVisible}
            animationType="fade"
            transparent={false}
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <Pressable style={StyleSheet.absoluteFill} onPress={handlePress}
                    onLongPress={() => {
                        holdingRef.current = true;
                        progress.stopAnimation(value => { pausedProgressRef.current = value; });
                    }}
                    onPressOut={() => {
                        if (!holdingRef.current) return;
                        holdingRef.current = false;
                        if (!replyError) runProgress(pausedProgressRef.current);
                    }}>
                {currentStory.imageUrl && imageStatus !== 'failed' && (
                    <MediaImage
                        key={`${currentStory.id}:${imageAttempt}`}
                        source={{ uri: currentStory.imageUrl }}
                        style={styles.storyImage}
                        resizeMode="contain"
                        onLoad={() => {
                            setImageStatus('loaded');
                            onSeen?.(currentStory.id);
                        }}
                        onError={() => setImageStatus('failed')}
                    />
                )}
                </Pressable>
                {currentStory.imageUrl && imageStatus === 'loading' && (
                    <View style={styles.mediaStatus} pointerEvents="none"><ActivityIndicator color="#fff" /></View>
                )}
                {(!currentStory.imageUrl || imageStatus === 'failed') && (
                    <View style={styles.mediaStatus} pointerEvents="box-none">
                        <ThemedText style={styles.toastText}>Story photo unavailable</ThemedText>
                        {!!currentStory.imageUrl && <Pressable accessibilityRole="button" style={styles.closeButton} onPress={() => {
                            setImageAttempt(value => value + 1);
                            setImageStatus('loading');
                        }}><ThemedText style={styles.toastText}>Try again</ThemedText></Pressable>}
                        <Pressable accessibilityRole="button" style={styles.closeButton} onPress={handleNext}>
                            <ThemedText style={styles.toastText}>Next story</ThemedText>
                        </Pressable>
                    </View>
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
                        {stories.map((story, index) => (story.userId || story.user.id || story.id) === authorKey && (
                            <View key={story.id} style={styles.progressBackground}>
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
                        <Pressable
                            style={styles.userInfo}
                            accessibilityRole="button"
                            accessibilityLabel={isOwnStory ? 'Open your profile' : `Open profile for ${currentStory.user.name}`}
                            disabled={!authorId}
                            onPress={openAuthorProfile}
                        >
                            <Avatar uri={currentStory.user.avatar} size={40} />
                            <View style={styles.userText}>
                                <ThemedText style={styles.userName}>{currentStory.user.name}</ThemedText>
                                <ThemedText style={styles.timeAgo}>{currentStory.timeAgo ?? 'Just now'}</ThemedText>
                            </View>
                        </Pressable>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <IconSymbol name="xmark" size={24} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Bottom Bar: Working message box */}
                {user && !isOwnStory && (currentStory.userId || currentStory.user.id) && (
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={styles.bottomBarContainer}
                    >
                        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
                            {replyError && <ThemedText accessibilityRole="alert" style={styles.toastText}>Reply failed. Try sending again.</ThemedText>}
                            <View style={styles.inputWrapper}>
                                <TextInput
                                    value={messageText}
                                    onChangeText={setMessageText}
                                    placeholder={`Send a message to ${currentStory.user.name.split(' ')[0]}...`}
                                    placeholderTextColor="rgba(255, 255, 255, 0.6)"
                                    style={styles.textInput}
                                    onFocus={pauseStory}
                                    onBlur={() => {
                                        if (!sendingRef.current && !replyError) resumeStory();
                                    }}
                                    editable={!sending}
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
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    storyImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
    },
    mediaStatus: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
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
