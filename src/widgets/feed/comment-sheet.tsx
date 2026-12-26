import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Comment {
    id: string;
    user: {
        id: string;
        name: string;
        avatar: string;
    };
    content: string;
    timeAgo: string;
    likes: number;
    hasLiked?: boolean;
    parentId?: string | null;
}

interface CommentSheetProps {
    initialCommentId?: string;
    isVisible: boolean;
    onClose: () => void;
    postTitle?: string;
    postId?: string;
    currentUserId?: string | null;
    onCommentPosted?: () => void;
}

export function CommentSheet({ isVisible, onClose, postTitle, postId, currentUserId, onCommentPosted, initialCommentId }: CommentSheetProps) {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [posting, setPosting] = useState(false);
    const [replyingTo, setReplyingTo] = useState<{ id: string, name: string } | null>(null);
    const [expandedThreads, setExpandedThreads] = useState<Set<string>>(new Set());
    const inputRef = React.useRef<any>(null);

    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'text');

    const loadComments = React.useCallback(async () => {
        if (!postId) return;
        setLoading(true);
        const { data } = await SocialService.getPostComments(postId);
        if (data) {
            if (initialCommentId) {
                const path = new Set<string>();
                let current = data.find((c: any) => c.id === initialCommentId);
                const visited = new Set<string>();
                while (current?.parent_id && !visited.has(current.id)) {
                    visited.add(current.id);
                    path.add(current.parent_id);
                    current = data.find((c: any) => c.id === current.parent_id);
                }
                setExpandedThreads(path);
            }
            setComments(data.map((c: any) => ({
                id: c.id,
                user: {
                    id: c.author?.id || c.author_id || '',
                    name: c.author?.full_name || c.author?.username || 'User',
                    avatar: c.author?.avatar_url || ''
                },
                content: c.content,
                timeAgo: c.created_at ? new Date(c.created_at).toLocaleDateString() : 'Just now',
                likes: c.likesCount || 0,
                hasLiked: c.hasLiked || false,
                parentId: c.parent_id
            })));
        }
        setLoading(false);
    }, [postId, initialCommentId]);

    const [wasVisible, setWasVisible] = useState(isVisible);
    if (wasVisible !== isVisible) {
        setWasVisible(isVisible);
        if (!isVisible) {
            setReplyingTo(null);
            setNewComment('');
            setExpandedThreads(new Set());
        }
    }

    React.useEffect(() => {
        if (!isVisible || !postId) return;
        const pendingLoad = setTimeout(() => { void loadComments(); }, 0);
        return () => clearTimeout(pendingLoad);
    }, [isVisible, postId, loadComments]);

    const handleLikeComment = async (commentId: string) => {
        const comment = comments.find(c => c.id === commentId);
        if (!comment) return;

        // Optimistic UI
        const newComments = comments.map(c => {
            if (c.id === commentId) {
                return {
                    ...c,
                    hasLiked: !c.hasLiked,
                    likes: c.hasLiked ? c.likes - 1 : c.likes + 1
                };
            }
            return c;
        });
        setComments(newComments);

        const { error } = await SocialService.toggleCommentLike(commentId);
        if (error) {
            // Rollback on error
            setComments(comments);
        }
    };

    const handleReply = (comment: Comment) => {
        setReplyingTo({ id: comment.id, name: comment.user.name });
        inputRef.current?.focus();
    };

    const handleOpenProfile = (userId: string) => {
        if (!userId) return;
        onClose();
        router.push(`/user/${userId}` as any);
    };

    const expandParentPath = React.useCallback((commentId: string, allComments: Comment[]) => {
        const path = new Set<string>();
        let current = allComments.find(c => c.id === commentId);
        while (current && current.parentId) {
            path.add(current.parentId);
            const parentId: string = current.parentId;
            current = allComments.find(c => c.id === parentId);
        }
        setExpandedThreads(prev => new Set([...prev, ...path]));
    }, []);


    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <ThemedView style={styles.sheetContainer}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={{ flex: 1 }}
                    >
                        <View style={styles.handle} />

                        <View style={[styles.header, { borderBottomColor: borderColor }]}>
                            <ThemedText style={styles.headerTitle}>Comments</ThemedText>
                            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                                <IconSymbol name="xmark" size={20} color={secondaryColor} />
                            </TouchableOpacity>
                        </View>

                        {loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="small" color={accentColor} />
                            </View>
                        ) : (
                            <View style={{ flex: 1, flexShrink: 1, overflowY: "scroll" }}>
                                <FlatList
                                    style={{ flex: 1 }}
                                    nestedScrollEnabled={true}
                                    keyboardShouldPersistTaps="handled"
                                    data={comments.filter(c => !c.parentId)}
                                    keyExtractor={(item) => item.id}
                                    renderItem={({ item }) => (
                                        <CommentNode
                                            comment={item}
                                            allComments={comments}
                                            expandedThreads={expandedThreads}
                                            setExpandedThreads={setExpandedThreads}
                                            onLike={handleLikeComment}
                                            onReply={handleReply}
                                            onOpenProfile={handleOpenProfile}
                                            accentColor={accentColor}
                                            secondaryColor={secondaryColor}
                                        />
                                    )}
                                    contentContainerStyle={styles.listContent}
                                    showsVerticalScrollIndicator={false}
                                    ListEmptyComponent={
                                        <View style={styles.emptyContainer}>
                                            <ThemedText style={{ color: secondaryColor }}>No comments yet. Be the first!</ThemedText>
                                        </View>
                                    }
                                />
                            </View>
                        )}

                        <View style={[styles.inputWrapper, { borderTopColor: borderColor, backgroundColor: cardBg, paddingBottom: insets.bottom + 10 }]}>
                            {replyingTo && (
                                <View style={[styles.replyIndicator, { backgroundColor: secondaryColor + '20' }]}>
                                    <ThemedText style={styles.replyingToText}>
                                        Replying to <ThemedText style={{ fontWeight: 'bold' }}>{replyingTo.name}</ThemedText>
                                    </ThemedText>
                                    <TouchableOpacity onPress={() => setReplyingTo(null)}>
                                        <IconSymbol name="xmark" size={14} color={secondaryColor} />
                                    </TouchableOpacity>
                                </View>
                            )}
                            <View style={styles.inputContainer}>
                                <Avatar source={undefined} size={32} />
                                <TextInput
                                    ref={inputRef}
                                    style={[styles.input, { color: textColor, backgroundColor: 'rgba(150,150,150,0.1)' }]}
                                    placeholder={replyingTo ? "Add a reply..." : "Add a comment..."}
                                    placeholderTextColor={secondaryColor}
                                    value={newComment}
                                    onChangeText={setNewComment}
                                    multiline
                                />
                                <TouchableOpacity
                                    disabled={!newComment.trim() || posting}
                                    style={[styles.postButton]}
                                    onPress={async () => {
                                        const text = newComment.trim();
                                        if (!text) return;
                                        if (postId) {
                                            setPosting(true);
                                            const { error } = await SocialService.addComment(postId, text, replyingTo?.id);
                                            if (!error) {
                                                onCommentPosted?.();
                                                setNewComment('');
                                                const pId = replyingTo?.id;
                                                setReplyingTo(null);
                                                // Refresh list immediately
                                                const { data } = await SocialService.getPostComments(postId);
                                                if (data) {
                                                    const mapped = data.map((c: any) => ({
                                                        id: c.id,
                                                        user: {
                                                            id: c.author?.id || c.author_id || '',
                                                            name: c.author?.full_name || c.author?.username || 'User',
                                                            avatar: c.author?.avatar_url || ''
                                                        },
                                                        content: c.content,
                                                        timeAgo: c.created_at ? new Date(c.created_at).toLocaleDateString() : 'Just now',
                                                        likes: c.likesCount || 0,
                                                        hasLiked: c.hasLiked || false,
                                                        parentId: c.parent_id
                                                    }));
                                                    setComments(mapped);

                                                    // Auto-expand the WHOLE PATH where the reply was added
                                                    if (pId) {
                                                        expandParentPath(pId, mapped);
                                                        // Also add the pId itself to show the new reply
                                                        setExpandedThreads(prev => new Set([...prev, pId]));
                                                    }
                                                }
                                            }
                                            setPosting(false);
                                        } else {
                                            setNewComment('');
                                        }
                                    }}
                                >
                                    <ThemedText style={[styles.postButtonText, { color: newComment.trim() && !posting ? accentColor : secondaryColor }]}>
                                        {posting ? '…' : 'Post'}
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </ThemedView>
            </View>
        </Modal>
    );
}

function CommentNode({
    comment,
    allComments,
    expandedThreads,
    setExpandedThreads,
    onLike,
    onReply,
    onOpenProfile,
    accentColor,
    secondaryColor,
    depth = 0
}: {
    comment: Comment;
    allComments: Comment[];
    expandedThreads: Set<string>;
    setExpandedThreads: React.Dispatch<React.SetStateAction<Set<string>>>;
    onLike: (id: string) => void;
    onReply: (comment: Comment) => void;
    onOpenProfile: (userId: string) => void;
    accentColor: string;
    secondaryColor: string;
    depth?: number;
}) {
    const replies = allComments.filter(c => c.parentId === comment.id);
    const isExpanded = expandedThreads.has(comment.id);
    const borderColor = useThemeColor({}, 'border');

    // Capping logic
    const MAX_INDENT_DEPTH = 2; // Flat from Level 3 onwards (Root, L1, L2 shifted)
    const isCapped = depth >= MAX_INDENT_DEPTH;
    const parent = allComments.find(c => c.id === comment.parentId);
    const showMention = depth >= 2; // Mention for Level 2+ (replies to replies)

    return (
        <View style={depth === 0 ? styles.commentThread : (isCapped ? styles.flatReplyWrapper : styles.replyWrapper)}>
            <View style={styles.commentItem}>
                <TouchableOpacity onPress={() => onOpenProfile(comment.user.id)} activeOpacity={0.7}>
                    <Avatar source={comment.user.avatar} size={depth === 0 ? 32 : 24} />
                </TouchableOpacity>
                <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                        <TouchableOpacity onPress={() => onOpenProfile(comment.user.id)} activeOpacity={0.7}>
                            <ThemedText style={styles.commentUserName}>{comment.user.name}</ThemedText>
                        </TouchableOpacity>
                        <ThemedText style={[styles.timeAgo, { color: secondaryColor }]}>{comment.timeAgo}</ThemedText>
                    </View>
                    <ThemedText style={styles.commentText}>
                        {showMention && parent && (
                            <ThemedText style={{ color: accentColor, fontWeight: '600' }}>
                                @{parent.user.name}{' '}
                            </ThemedText>
                        )}
                        {comment.content}
                    </ThemedText>
                    <View style={styles.commentAction}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => onLike(comment.id)}
                        >
                            <IconSymbol
                                name={comment.hasLiked ? "heart.fill" : "heart"}
                                size={14}
                                color={comment.hasLiked ? accentColor : secondaryColor}
                            />
                            <ThemedText style={[styles.actionText, { color: comment.hasLiked ? accentColor : secondaryColor }]}>
                                {comment.likes}
                            </ThemedText>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, { marginLeft: 16 }]}
                            onPress={() => onReply(comment)}
                        >
                            <ThemedText style={[styles.actionText, { color: secondaryColor }]}>Reply</ThemedText>
                        </TouchableOpacity>

                    </View>

                    {/* At D1 level: gather ALL descendants and render them flat */}
                    {depth === 1 && replies.length > 0 && !isExpanded && (
                        <TouchableOpacity
                            style={styles.viewRepliesButton}
                            onPress={() => {
                                const newExpanded = new Set(expandedThreads);
                                newExpanded.add(comment.id);
                                setExpandedThreads(newExpanded);
                            }}
                        >
                            <View style={[styles.viewRepliesLine, { backgroundColor: borderColor }]} />
                            <ThemedText style={[styles.viewRepliesText, { color: secondaryColor }]}>
                                View {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                            </ThemedText>
                        </TouchableOpacity>
                    )}

                    {depth === 1 && isExpanded && replies.length > 0 && (
                        <View style={styles.nestedReplies}>
                            {/* Gather ALL descendants and render flat */}
                            {(() => {
                                const getAllDescendants = (parentId: string): Comment[] => {
                                    const children = allComments.filter(c => c.parentId === parentId);
                                    return children.flatMap(child => [child, ...getAllDescendants(child.id)]);
                                };
                                const allDescendants = getAllDescendants(comment.id);
                                return allDescendants.map((descendant) => {
                                    const descendantParent = allComments.find(c => c.id === descendant.parentId);
                                    return (
                                        <View key={descendant.id} style={styles.flatReplyWrapper}>
                                            <View style={styles.commentItem}>
                                                <TouchableOpacity onPress={() => onOpenProfile(descendant.user.id)} activeOpacity={0.7}>
                                                    <Avatar source={descendant.user.avatar} size={24} />
                                                </TouchableOpacity>
                                                <View style={styles.commentContent}>
                                                    <View style={styles.commentHeader}>
                                                        <TouchableOpacity onPress={() => onOpenProfile(descendant.user.id)} activeOpacity={0.7}>
                                                            <ThemedText style={styles.commentUserName}>{descendant.user.name}</ThemedText>
                                                        </TouchableOpacity>
                                                        <ThemedText style={[styles.timeAgo, { color: secondaryColor }]}>{descendant.timeAgo}</ThemedText>
                                                    </View>
                                                    <ThemedText style={styles.commentText}>
                                                        {descendantParent && (
                                                            <ThemedText style={{ color: accentColor, fontWeight: '600' }}>
                                                                @{descendantParent.user.name}{' '}
                                                            </ThemedText>
                                                        )}
                                                        {descendant.content}
                                                    </ThemedText>
                                                    <View style={styles.commentAction}>
                                                        <TouchableOpacity
                                                            style={styles.actionButton}
                                                            onPress={() => onLike(descendant.id)}
                                                        >
                                                            <IconSymbol
                                                                name={descendant.hasLiked ? "heart.fill" : "heart"}
                                                                size={14}
                                                                color={descendant.hasLiked ? accentColor : secondaryColor}
                                                            />
                                                            <ThemedText style={[styles.actionText, { color: descendant.hasLiked ? accentColor : secondaryColor }]}>
                                                                {descendant.likes}
                                                            </ThemedText>
                                                        </TouchableOpacity>
                                                        <TouchableOpacity
                                                            style={[styles.actionButton, { marginLeft: 16 }]}
                                                            onPress={() => onReply(descendant)}
                                                        >
                                                            <ThemedText style={[styles.actionText, { color: secondaryColor }]}>Reply</ThemedText>
                                                        </TouchableOpacity>
                                                    </View>
                                                </View>
                                            </View>
                                        </View>
                                    );
                                });
                            })()}
                            <TouchableOpacity
                                style={styles.hideRepliesButton}
                                onPress={() => {
                                    const newExpanded = new Set(expandedThreads);
                                    newExpanded.delete(comment.id);
                                    setExpandedThreads(newExpanded);
                                }}
                            >
                                <ThemedText style={[styles.viewRepliesText, { color: secondaryColor }]}>
                                    Hide replies
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* D0: normal recursive for D1 children only */}
                    {depth === 0 && replies.length > 0 && !isExpanded && (
                        <TouchableOpacity
                            style={styles.viewRepliesButton}
                            onPress={() => {
                                const newExpanded = new Set(expandedThreads);
                                newExpanded.add(comment.id);
                                setExpandedThreads(newExpanded);
                            }}
                        >
                            <View style={[styles.viewRepliesLine, { backgroundColor: borderColor }]} />
                            <ThemedText style={[styles.viewRepliesText, { color: secondaryColor }]}>
                                View {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                            </ThemedText>
                        </TouchableOpacity>
                    )}

                    {depth === 0 && isExpanded && replies.length > 0 && (
                        <View style={styles.nestedReplies}>
                            {replies.map((reply) => (
                                <CommentNode
                                    key={reply.id}
                                    comment={reply}
                                    allComments={allComments}
                                    expandedThreads={expandedThreads}
                                    setExpandedThreads={setExpandedThreads}
                                    onLike={onLike}
                                    onReply={onReply}
                                    onOpenProfile={onOpenProfile}
                                    accentColor={accentColor}
                                    secondaryColor={secondaryColor}
                                    depth={1}
                                />
                            ))}
                            <TouchableOpacity
                                style={styles.hideRepliesButton}
                                onPress={() => {
                                    const newExpanded = new Set(expandedThreads);
                                    newExpanded.delete(comment.id);
                                    setExpandedThreads(newExpanded);
                                }}
                            >
                                <ThemedText style={[styles.viewRepliesText, { color: secondaryColor }]}>
                                    Hide replies
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sheetContainer: {
        height: '75%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
        flexDirection: 'column',
    },
    handle: {
        width: 40,
        height: 5,
        backgroundColor: 'rgba(150, 150, 150, 0.3)',
        borderRadius: 3,
        alignSelf: 'center',
        marginTop: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    closeButton: {
        position: 'absolute',
        right: 16,
    },
    listContent: {
        padding: 16,
        flexGrow: 1,
    },
    commentItem: {
        flexDirection: 'row',
    },
    replyWrapper: {
    },
    flatReplyWrapper: {
    },
    nestedReplies: {
        marginLeft: 6,
        paddingLeft: 12,
        borderLeftWidth: 1.5,
        borderLeftColor: 'rgba(150, 150, 150, 0.2)',
    },
    commentThread: {
        marginBottom: 20,
    },
    viewRepliesButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 2,
    },
    hideRepliesButton: {
        marginLeft: 2,
    },
    viewRepliesLine: {
        width: 30,
        height: 1,
        marginRight: 8,
    },
    viewRepliesText: {
        fontSize: 12,
        fontWeight: '600',
    },
    commentContent: {
        flex: 1,
        marginLeft: 12,
    },
    commentHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    commentUserName: {
        fontSize: 14,
        fontWeight: 'bold',
        marginRight: 8,
    },
    timeAgo: {
        fontSize: 12,
    },
    commentText: {
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 8,
    },
    commentAction: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionText: {
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    inputWrapper: {
        borderTopWidth: 1,
    },
    replyIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    replyingToText: {
        fontSize: 12,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
    },
    input: {
        flex: 1,
        marginHorizontal: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        fontSize: 14,
        maxHeight: 100,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    postButton: {
        paddingHorizontal: 8,
    },
    postButtonText: {
        fontWeight: 'bold',
        fontSize: 14,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    replyingToLabel: {
        fontSize: 11,
        marginLeft: 8,
        fontStyle: 'italic',
    },
});
