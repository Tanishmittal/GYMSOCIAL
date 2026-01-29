import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { Story } from '@/types';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, GestureResponderEvent, Image, Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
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
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (isVisible) {
            setCurrentIndex(initialIndex);
            startProgress();
        } else {
            progress.setValue(0);
        }
    }, [isVisible, initialIndex]);

    const startProgress = () => {
        progress.setValue(0);
        Animated.timing(progress, {
            toValue: 1,
            duration: STORY_DURATION,
            useNativeDriver: false,
        }).start(({ finished }) => {
            if (finished) {
                handleNext();
            }
        });
    };

    const handleNext = () => {
        if (currentIndex < stories.length - 1) {
            setCurrentIndex(currentIndex + 1);
            startProgress();
        } else {
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
            startProgress();
        } else {
            onClose();
        }
    };

    const handlePress = (e: GestureResponderEvent) => {
        const x = e.nativeEvent.locationX;
        if (x < width / 3) {
            handlePrev();
        } else {
            handleNext();
        }
    };

    if (!isVisible || stories.length === 0) return null;

    const currentStory = stories[currentIndex];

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

                {/* Bottom Bar (Optional: Reply text input could go here) */}
                <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 20 }]}>
                    <TouchableOpacity style={styles.replyButton}>
                        <ThemedText style={styles.replyText}>Send a message...</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.heartButton}>
                        <IconSymbol name="heart" size={24} color="#FFF" />
                    </TouchableOpacity>
                </View>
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
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        gap: 16,
    },
    replyButton: {
        flex: 1,
        height: 48,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.5)',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    replyText: {
        color: '#FFF',
        fontSize: 14,
    },
    heartButton: {
        padding: 8,
    }
});
