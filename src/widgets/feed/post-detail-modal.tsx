import { calculateLikeState } from '@/domains';
import { Avatar } from '@/elements/avatar';
import { Badge } from '@/elements/badge';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import { ResizeMode, Video } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
    Dimensions,
    Image,
    Modal,
    Pressable,
    Share,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommentSheet } from './comment-sheet';

interface PostDetailModalProps {
    visible: boolean;
    onClose: () => void;
    posts: Post[];
    initialIndex: number;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function PostDetailModal({ visible, onClose, posts, initialIndex }: PostDetailModalProps) {
    if (visible) {
        console.log('[PostDetailModal] Render - posts.length:', posts?.length, 'initialIndex:', initialIndex);
    }
    const { user } = useAuth();
    const currentUserId = user?.id ?? null;
    const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);
    const insets = useSafeAreaInsets();
    const [isCommentSheetVisible, setCommentSheetVisible] = useState(false);

    // Filter for video posts only
    const videoPosts = (posts || []).filter(p => p.mediaType === 'video' || p.videoUrl);
    const currentPost = videoPosts && videoPosts[currentIndex] ? videoPosts[currentIndex] : null;

    // Like State
    const [liked, setLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);

    useEffect(() => {
        if (visible) {
            setCurrentIndex(initialIndex);
        }
    }, [visible, initialIndex]);

    useEffect(() => {
        if (visible && currentPost) {
            setLiked(currentPost.hasLiked || false);
            setLikesCount(currentPost.likesCount || 0);
        }
    }, [visible, currentPost]);

    const handleLike = async () => {
        if (!currentPost) return;
        const nextState = calculateLikeState(likesCount, liked);
        setLiked(nextState.hasLiked);
        setLikesCount(nextState.likesCount);

        const { error } = await SocialService.toggleLike(currentPost.id);
        if (error) {
            setLiked(!nextState.hasLiked);
            setLikesCount(liked ? likesCount : likesCount);
        }
    };

    const handleShare = async () => {
        if (!currentPost) return;
        try {
            const mediaUrl = currentPost.videoUrl || currentPost.imageUrl;
            const shareMessage = `${currentPost.user.name}: ${currentPost.content}${mediaUrl ? `\n\nView Media: ${mediaUrl}` : ''}`;
            await Share.share({
                message: shareMessage,
                url: mediaUrl,
            });
        } catch (error) {
            console.error('Error sharing post:', error);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
    };

    const handleNext = () => {
        if (currentIndex < videoPosts.length - 1) setCurrentIndex(currentIndex + 1);
    };

    if (!visible || !currentPost) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                {/* Main Media */}
                <View style={styles.mediaContainer}>
                    {currentPost.videoUrl ? (
                        <Video
                            source={{ uri: currentPost.videoUrl }}
                            style={styles.mainImage}
                            resizeMode={ResizeMode.CONTAIN}
                            shouldPlay
                            isLooping
                            useNativeControls={false}
                        />
                    ) : currentPost.imageUrl ? (
                        <Image
                            source={{ uri: currentPost.imageUrl }}
                            style={styles.mainImage}
                            resizeMode="contain"
                        />
                    ) : (
                        <View style={styles.placeholder}>
                            <ThemedText style={styles.placeholderText}>{currentPost.content}</ThemedText>
                        </View>
                    )}

                    {/* Gradient Overlays for Visibility */}
                    <LinearGradient
                        colors={['rgba(0,0,0,0.6)', 'transparent']}
                        style={styles.topGradient}
                    />
                    <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.8)']}
                        style={styles.bottomGradient}
                    />
                </View>

                {/* Top Overlay: Header */}
                <View style={[styles.header, { top: insets.top + 10 }]}>
                    <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                        <IconSymbol name="chevron.left" size={28} color="#fff" style={styles.iconShadow} />
                    </TouchableOpacity>
                    <View style={styles.userInfo}>
                        <Avatar uri={currentPost.user.avatar} size={36} />
                        <View style={styles.userText}>
                            <ThemedText style={styles.userName}>{currentPost.user.name}</ThemedText>
                            <ThemedText style={styles.metadata}>
                                {currentPost.timeAgo} • {currentPost.location || 'GymSocial'}
                            </ThemedText>
                        </View>
                    </View>
                </View>

                {/* Side Actions Overlay */}
                <View style={styles.sideActions}>
                    <TouchableOpacity style={styles.actionItem} onPress={handleLike}>
                        <View>
                            <IconSymbol name={liked ? "heart.fill" : "heart"} size={24} color={liked ? "#E31837" : "#ffffff"} style={styles.iconShadow} />
                        </View>
                        <ThemedText style={styles.actionCount}>{likesCount}</ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem} onPress={() => setCommentSheetVisible(true)}>
                        <View style={styles.iconCircle}>
                            <IconSymbol name="message.fill" size={24} color="#ffffff" style={styles.iconShadow} />
                        </View>
                        <ThemedText style={styles.actionCount}>{currentPost.commentsCount}</ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionItem} onPress={handleShare}>
                        <View style={styles.iconCircle}>
                            <IconSymbol name="share.fill" size={22} color="#ffffff" style={styles.iconShadow} />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Bottom Overlay: Content */}
                {((currentPost.stats && currentPost.stats.length > 0) || currentPost.content?.trim()) && (
                    <View style={[styles.bottomContent, { paddingBottom: insets.bottom + 20 }]}>
                        {currentPost.stats && currentPost.stats.length > 0 && (
                            <View style={styles.statsRow}>
                                {currentPost.stats.map((stat, idx) => (
                                    <Badge
                                        key={idx}
                                        label={`${stat.value} ${stat.label}`}
                                        variant="achievement"
                                        style={styles.badge}
                                    />
                                ))}
                            </View>
                        )}
                        {currentPost.content?.trim() && (
                            <ThemedText style={styles.caption} numberOfLines={3}>
                                {currentPost.content}
                            </ThemedText>
                        )}
                    </View>
                )}

                {/* Navigation Areas */}
                <View style={styles.navOverlay}>
                    <Pressable style={styles.navSide} onPress={handlePrev} />
                    <View style={{ flex: 1.5 }} />
                    <Pressable style={styles.navSide} onPress={handleNext} />
                </View>

                <CommentSheet
                    isVisible={isCommentSheetVisible}
                    onClose={() => setCommentSheetVisible(false)}
                    postId={currentPost?.id}
                    postTitle={currentPost?.content}
                    currentUserId={currentUserId}
                />
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    mainImage: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
    },
    placeholder: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        backgroundColor: '#1a1a1a',
    },
    placeholderText: {
        color: '#fff',
        fontSize: 18,
        textAlign: 'center',
        lineHeight: 26,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10,
    },
    mediaContainer: {
        flex: 1,
        position: 'relative',
    },
    topGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 180,
    },
    bottomGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 240,
    },
    iconShadow: {
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    header: {
        position: 'absolute',
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        zIndex: 20,
    },
    closeButton: {
        padding: 8,
        marginRight: 8,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userText: {
        marginLeft: 12,
    },
    userName: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '700',
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    metadata: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 12,
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    sideActions: {
        position: 'absolute',
        right: 12,
        bottom: 20,
        alignItems: 'center',
        gap: 20,
        zIndex: 20,
    },
    actionItem: {
        alignItems: 'center',
    },
    iconCircle: {
        borderRadius: 24,
        backgroundColor: 'rgba(0, 0, 0, 0)',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    activeIcon: {
        backgroundColor: '#E31837',
        borderRadius: 24,
    },
    actionCount: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    bottomContent: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 80,
        padding: 20,
        zIndex: 20,
    },
    statsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 12,
    },
    badge: {
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    caption: {
        color: '#fff',
        fontSize: 15,
        lineHeight: 20,
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    navOverlay: {
        ...StyleSheet.absoluteFillObject,
        flexDirection: 'row',
        zIndex: 10,
    },
    navSide: {
        flex: 1,
    }
});
