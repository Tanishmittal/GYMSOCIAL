import { Avatar } from '@/components/ui/avatar';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import React, { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Comment {
    id: string;
    user: {
        name: string;
        avatar: string;
    };
    content: string;
    timeAgo: string;
    likes: number;
}

const MOCK_COMMENTS: Comment[] = [
    {
        id: 'c1',
        user: { name: 'Jessica R.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200' },
        content: 'Great work Sarah! That form is perfect. 🔥',
        timeAgo: '2h',
        likes: 12
    },
    {
        id: 'c2',
        user: { name: 'Mike P.', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200' },
        content: 'Impressive weights. Keep pushing!',
        timeAgo: '1h',
        likes: 5
    }
];

interface CommentSheetProps {
    isVisible: boolean;
    onClose: () => void;
    postTitle?: string;
    postId?: string;
    currentUserId?: string | null;
    onCommentPosted?: () => void;
}

export function CommentSheet({ isVisible, onClose, postTitle, postId, currentUserId, onCommentPosted }: CommentSheetProps) {
    const insets = useSafeAreaInsets();
    const [newComment, setNewComment] = useState('');
    const [posting, setPosting] = useState(false);
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'text');

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <ThemedView style={[styles.sheetContainer, { paddingBottom: insets.bottom + 10 }]}>
                    <View style={styles.handle} />

                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <ThemedText style={styles.headerTitle}>Comments</ThemedText>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <IconSymbol name="xmark" size={20} color={secondaryColor} />
                        </TouchableOpacity>
                    </View>

                    <FlatList
                        data={MOCK_COMMENTS}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <View style={styles.commentItem}>
                                <Avatar uri={item.user.avatar} size={32} />
                                <View style={styles.commentContent}>
                                    <View style={styles.commentHeader}>
                                        <ThemedText style={styles.commentUserName}>{item.user.name}</ThemedText>
                                        <ThemedText style={[styles.timeAgo, { color: secondaryColor }]}>{item.timeAgo}</ThemedText>
                                    </View>
                                    <ThemedText style={styles.commentText}>{item.content}</ThemedText>
                                    <TouchableOpacity style={styles.commentAction}>
                                        <IconSymbol name="heart" size={14} color={secondaryColor} />
                                        <ThemedText style={[styles.actionText, { color: secondaryColor }]}>{item.likes}</ThemedText>
                                        <TouchableOpacity style={{ marginLeft: 16 }}>
                                            <ThemedText style={[styles.actionText, { color: secondaryColor }]}>Reply</ThemedText>
                                        </TouchableOpacity>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                    />

                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
                    >
                        <View style={[styles.inputContainer, { borderTopColor: borderColor }]}>
                            <Avatar uri="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100" size={32} />
                            <TextInput
                                style={[styles.input, { color: textColor, backgroundColor: 'rgba(150,150,150,0.1)' }]}
                                placeholder="Add a comment..."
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
                                        const { error } = await SocialService.addComment(postId, text);
                                        if (!error) {
                                            onCommentPosted?.();
                                            setNewComment('');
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
                    </KeyboardAvoidingView>
                </ThemedView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sheetContainer: {
        height: '75%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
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
    },
    commentItem: {
        flexDirection: 'row',
        marginBottom: 20,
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
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderTopWidth: 1,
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
    postButton: {
        paddingHorizontal: 8,
    },
    postButtonText: {
        fontWeight: 'bold',
        fontSize: 14,
    }
});
