import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useChatListPage } from './useChatListPage';

export function ChatListPage() {
    const {
        user,
        authLoading,
        loading,
        error,
        filtered,
        search,
        setSearch,
        retryLoad,
        navigateToChat,
        handleBack,
    } = useChatListPage();

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Messages"
                leftAction={{ icon: 'chevron.left', onPress: handleBack }}
                rightActions={[{ icon: 'square.and.pencil', onPress: () => console.log('New message') }]}
            />

            <View style={styles.searchContainer}>
                <View style={[styles.searchBar, { backgroundColor: cardColor, borderColor }]}>
                    <IconSymbol name="search" size={18} color={secondaryText} />
                    <TextInput
                        style={[styles.searchInput, { color: textColor }]}
                        placeholder="Search messages..."
                        placeholderTextColor={secondaryText}
                        value={search}
                        onChangeText={setSearch}
                    />
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {authLoading || loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" />
                        <ThemedText style={styles.loadingText}>Loading messages...</ThemedText>
                    </View>
                ) : !user ? (
                    <EmptyState
                        title="Sign in to view messages"
                        description="Your conversations will appear here once you’re signed in."
                    />
                ) : error ? (
                    <EmptyState
                        title="Couldn’t load messages"
                        description={error}
                        actionLabel="Retry"
                        onActionPress={retryLoad}
                    />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        title="No conversations yet"
                        description="Start chatting with a friend or trainer."
                    />
                ) : (
                    filtered.map((conv) => (
                        <TouchableOpacity
                            key={conv.id}
                            style={[styles.convItem, { borderBottomColor: borderColor }]}
                            onPress={() => navigateToChat(conv.id)}
                        >
                            <View style={styles.avatarWrapper}>
                                <Image source={{ uri: conv.user.avatar }} style={styles.avatar} />
                                {conv.user.isOnline && (
                                    <View style={[styles.onlineIndicator, { borderColor: backgroundColor }]} />
                                )}
                            </View>

                            <View style={styles.convContent}>
                                <View style={styles.convHeader}>
                                    <ThemedText style={styles.userName}>{conv.user.name}</ThemedText>
                                    <ThemedText style={[styles.timeText, { color: secondaryText }]}>{conv.time}</ThemedText>
                                </View>
                                <View style={styles.convFooter}>
                                    <ThemedText
                                        style={[styles.lastMessage, conv.unreadCount > 0 && { fontWeight: '600', color: textColor }]}
                                        numberOfLines={1}
                                    >
                                        {conv.lastMessage}
                                    </ThemedText>
                                    {conv.unreadCount > 0 && (
                                        <View style={[styles.unreadBadge, { backgroundColor: primaryColor }]}>
                                            <ThemedText style={styles.unreadText}>{conv.unreadCount}</ThemedText>
                                        </View>
                                    )}
                                </View>
                            </View>
                            <IconSymbol name="chevron.right" size={16} color={borderColor} />
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        paddingHorizontal: 20,
        paddingTop: 20,
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        opacity: 0.7,
    },
    searchContainer: {
        padding: 20,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    convItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 16,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#12B76A',
        borderWidth: 2,
    },
    convContent: {
        flex: 1,
        marginRight: 8,
    },
    convHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 16,
        fontWeight: '700',
    },
    timeText: {
        fontSize: 12,
    },
    convFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lastMessage: {
        fontSize: 14,
        color: '#667085',
        flex: 1,
        marginRight: 8,
    },
    unreadBadge: {
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    unreadText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: 'bold',
    }
});
