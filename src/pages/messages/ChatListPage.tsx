import { Avatar } from '@/elements/avatar';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import {
    ActivityIndicator,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { useChatListPage } from './useChatListPage';

export function ChatListPage() {
    const isDark = useColorScheme() === 'dark';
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
    const accentColor = useThemeColor({}, 'accent');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
            <ThemedView style={styles.container}>
                <ScreenHeader
                    title="Messages"
                    leftAction={{ icon: 'chevron.left', onPress: handleBack }}
                />

                {/* Floating Capsule Search Bar */}
                {user && (
                    <View style={styles.searchContainer}>
                        <View style={[styles.searchBar, { backgroundColor: cardColor, borderColor }]}>
                            <IconSymbol name="magnifyingglass" size={17} color={secondaryText} />
                            <TextInput
                                style={[styles.searchInput, { color: textColor }]}
                                placeholder="Search athletes or messages..."
                                placeholderTextColor={secondaryText}
                                value={search}
                                onChangeText={setSearch}
                                returnKeyType="search"
                            />
                            {search.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => setSearch('')}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <IconSymbol name="xmark.circle.fill" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>
                )}

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={loading}
                            onRefresh={retryLoad}
                            tintColor={accentColor}
                            colors={[accentColor]}
                        />
                    }
                >
                    <View style={styles.listWrapper}>
                        {authLoading || loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color={accentColor} />
                                <ThemedText style={[styles.loadingText, { color: secondaryText }]}>
                                    Loading messages...
                                </ThemedText>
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
                            <View style={{ paddingTop: 30, paddingHorizontal: 16 }}>
                                <EmptyState
                                    title={search.trim() ? "No results found" : "No conversations yet"}
                                    description={search.trim() ? `Couldn't find any chats matching "${search}"` : "Start chatting with a friend or trainer."}
                                    actionLabel={search.trim() ? "Clear Search" : undefined}
                                    onActionPress={search.trim() ? () => setSearch('') : undefined}
                                />
                            </View>
                        ) : (
                            filtered.map((conv) => {
                                const hasUnread = conv.unreadCount > 0;
                                return (
                                    <TouchableOpacity
                                        key={conv.id}
                                        activeOpacity={0.85}
                                        style={[
                                            styles.convCard,
                                            {
                                                backgroundColor: hasUnread
                                                    ? (isDark ? '#1A1A1E' : '#F5F8FF')
                                                    : cardColor,
                                                borderColor: hasUnread
                                                    ? (isDark ? 'rgba(255, 94, 58, 0.35)' : 'rgba(255, 94, 58, 0.25)')
                                                    : borderColor,
                                            },
                                        ]}
                                        onPress={() => navigateToChat(conv.id)}
                                    >
                                        <View style={styles.avatarWrapper}>
                                            <Avatar
                                                uri={conv.user.avatar}
                                                name={conv.user.name}
                                                size={50}
                                            />
                                            {conv.user.isOnline && (
                                                <View
                                                    style={[
                                                        styles.onlineIndicator,
                                                        {
                                                            borderColor: hasUnread
                                                                ? (isDark ? '#1A1A1E' : '#F5F8FF')
                                                                : cardColor,
                                                        },
                                                    ]}
                                                />
                                            )}
                                        </View>

                                        <View style={styles.convContent}>
                                            <View style={styles.convHeader}>
                                                <ThemedText style={styles.userName} numberOfLines={1}>
                                                    {conv.user.name}
                                                </ThemedText>
                                                <ThemedText style={[styles.timeText, { color: secondaryText }]}>
                                                    {conv.time}
                                                </ThemedText>
                                            </View>
                                            <View style={styles.convFooter}>
                                                <ThemedText
                                                    style={[
                                                        styles.lastMessage,
                                                        { color: hasUnread ? textColor : secondaryText },
                                                        hasUnread && { fontWeight: '700' },
                                                    ]}
                                                    numberOfLines={1}
                                                >
                                                    {conv.lastMessage}
                                                </ThemedText>
                                                {hasUnread && (
                                                    <View style={[styles.unreadBadge, { backgroundColor: primaryColor }]}>
                                                        <ThemedText style={styles.unreadText}>
                                                            {conv.unreadCount}
                                                        </ThemedText>
                                                    </View>
                                                )}
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })
                        )}
                    </View>
                </ScrollView>
            </ThemedView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    searchContainer: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 6,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        minHeight: 44,
        borderRadius: 22,
        borderWidth: 1,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 14.5,
        padding: 0,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    scrollContent: {
        paddingBottom: 40,
        paddingTop: 6,
    },
    listWrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    loadingContainer: {
        paddingHorizontal: 20,
        paddingTop: 30,
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 13,
        fontWeight: '600',
    },
    convCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginBottom: 10,
        borderRadius: 20,
        borderWidth: 1,
        padding: 14,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 14,
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 1,
        right: 1,
        width: 13,
        height: 13,
        borderRadius: 6.5,
        backgroundColor: '#30D158',
        borderWidth: 2,
    },
    convContent: {
        flex: 1,
    },
    convHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.2,
        flex: 1,
        marginRight: 8,
    },
    timeText: {
        fontSize: 11.5,
        fontWeight: '500',
    },
    convFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lastMessage: {
        fontSize: 13.5,
        flex: 1,
        marginRight: 8,
    },
    unreadBadge: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    unreadText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
    },
});

