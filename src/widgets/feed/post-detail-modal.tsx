import { MediaImage } from '@/elements/media-image';
import { calculateLikeState } from '@/domains';
import { Avatar } from '@/elements/avatar';
import { Badge } from '@/elements/badge';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import { sharePost } from '@/utils/share';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommentSheet } from './comment-sheet';
import { PostActionMenu } from './post-action-menu';

interface PostDetailModalProps {
    visible: boolean;
    onClose: () => void;
    posts: Post[];
    initialIndex: number;
    onPostDeleted?: (postId: string) => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function PostVideoPlayer({ uri, style }: { uri: string; style: any }) {
    const player = useVideoPlayer(uri, (p) => {
        p.loop = true;
        p.play();
    });

    return (
        <VideoView
            player={player}
            style={style}
            contentFit="contain"
            nativeControls={false}
        />
    );
}

export function PostDetailModal({ visible, onClose, posts, initialIndex, onPostDeleted }: PostDetailModalProps) {
    if (visible) {
        console.log('[PostDetailModal] Render - posts.length:', posts?.length, 'initialIndex:', initialIndex);
    }
    const { user } = useAuth();
    const currentUserId = user?.id ?? null;
    const [currentIndex, setCurrentIndex] = useState(initialIndex || 0);
    const insets = useSafeAreaInsets();
    const [isCommentSheetVisible, setCommentSheetVisible] = useState(false);
    const [isActionMenuVisible, setActionMenuVisible] = useState(false);

    const [previousSelection, setPreviousSelection] = useState({ visible, initialIndex });
    if (previousSelection.visible !== visible || previousSelection.initialIndex !== initialIndex) {
        setPreviousSelection({ visible, initialIndex });
        if (visible) setCurrentIndex(initialIndex);
    }

    // Filter for video posts only
    const videoPosts = (posts || []).filter(p => p.mediaType === 'video' || p.videoUrl);
    const currentPost = videoPosts && videoPosts[currentIndex] ? videoPosts[currentIndex] : null;

    // Like & View State
    const [liked, setLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);
    const [viewsCount, setViewsCount] = useState(0);

    const activePost = visible ? currentPost : null;
    const [previousPost, setPreviousPost] = useState<Post | null>(null);
    if (previousPost !== activePost) {
        setPreviousPost(activePost);
        if (activePost) {
            setLiked(activePost.hasLiked || false);
            setLikesCount(activePost.likesCount || 0);
            setViewsCount(activePost.viewsCount || 0);
        }
    }

    useEffect(() => {
        if (!activePost) return;
        let active = true;
        SocialService.recordPostView(activePost.id).then(({ viewsCount: updated }) => {
            if (active && updated > 0) setViewsCount(updated);
        });
        return () => { active = false; };
    }, [activePost]);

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
        await sharePost(currentPost);
    };

    const handlePrev = () => {
        if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
    };

    const handleNext = () => {
        if (currentIndex < videoPosts.length - 1) setCurrentIndex(currentIndex + 1);
    };

    const confirmDeletePost = () => {
        Alert.alert(
            'Delete Reel',
            'Are you sure you want to delete this reel? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: handleDeletePost
                }
            ]
        );
    };

    const handleDeletePost = async () => {
        if (!currentPost) return;
        try {
            const { error } = await SocialService.deletePost(currentPost.id);
            if (error) {
                Alert.alert('Error', error.message || 'Failed to delete reel. Please try again.');
                return;
            }
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            if (onPostDeleted) {
                onPostDeleted(currentPost.id);
            }
            if (videoPosts.length <= 1) {
                onClose();
            } else if (currentIndex >= videoPosts.length - 1) {
                setCurrentIndex(Math.max(0, currentIndex - 1));
            }
        } catch (err: any) {
            Alert.alert('Error', err.message || 'An unexpected error occurred while deleting.');
        }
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
                        <PostVideoPlayer
                            uri={currentPost.videoUrl}
                            style={styles.mainImage}
                        />
                    ) : currentPost.imageUrl ? (
                        <MediaImage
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
                    <View style={styles.headerLeft}>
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
                    {currentUserId === currentPost.userId && (
                        <TouchableOpacity
                            style={styles.moreButton}
                            onPress={() => setActionMenuVisible(true)}
                            accessibilityLabel="More options"
                        >
                            <IconSymbol name="ellipsis" size={24} color="#fff" style={styles.iconShadow} />
                        </TouchableOpacity>
                    )}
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

                    <View style={styles.actionItem}>
                        <View style={styles.iconCircle}>
                            <IconSymbol name="eye" size={20} color="#ffffff" style={styles.iconShadow} />
                        </View>
                        <ThemedText style={styles.actionCount}>{viewsCount}</ThemedText>
                    </View>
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

                <PostActionMenu
                    isVisible={isActionMenuVisible}
                    onClose={() => setActionMenuVisible(false)}
                    actions={[
                        { label: 'Share Reel', icon: 'share.fill', onPress: handleShare },
                        {
                            label: 'Delete Reel',
                            icon: 'trash.fill',
                            color: '#F04438',
                            onPress: confirmDeletePost
                        }
                    ]}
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
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        zIndex: 20,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    moreButton: {
        padding: 8,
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
        ...StyleSheet.absoluteFill,
        flexDirection: 'row',
        zIndex: 10,
    },
    navSide: {
        flex: 1,
    }
});
