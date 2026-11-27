import { Avatar } from '@/elements/avatar';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatFilterType, useChatListPage } from './useChatListPage';

export function ChatListPage() {
    const isDark = useColorScheme() === 'dark';
    const insets = useSafeAreaInsets();
    const {
        user,
        authLoading,
        loading,
        error,
        filtered,
        filter,
        setFilter,
        totalUnreadCount,
        activeUsers,
        search,
        setSearch,
        retryLoad,
        navigateToChat,
        navigateToDiscover,
        handleBack,
    } = useChatListPage();

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const handleFilterPress = (type: ChatFilterType) => {
        if (Platform.OS !== 'web') {
            Haptics.selectionAsync().catch(() => {});
        }
        setFilter(type);
    };

    const handleChatPress = (id: string) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        navigateToChat(id);
    };

    // Shimmering skeleton loader for chats
    const renderSkeletonLoader = () => (
        <View style={styles.skeletonContainer}>
            {[1, 2, 3, 4, 5].map((key) => (
                <View
                    key={key}
                    style={[
                        styles.skeletonCard,
                        {
                            backgroundColor: isDark ? '#141418' : '#F9F9FB',
                            borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
                        },
                    ]}
                >
                    <View
                        style={[
                            styles.skeletonAvatar,
                            { backgroundColor: isDark ? '#222228' : '#EAEAEF' },
                        ]}
                    />
                    <View style={styles.skeletonContent}>
                        <View
                            style={[
                                styles.skeletonLineLong,
                                { backgroundColor: isDark ? '#222228' : '#EAEAEF' },
                            ]}
                        />
                        <View
                            style={[
                                styles.skeletonLineShort,
                                { backgroundColor: isDark ? '#1A1A20' : '#F0F0F5' },
                            ]}
                        />
                    </View>
                </View>
            ))}
        </View>
    );

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFill,
                { backgroundColor: isDark ? '#08080A' : '#FAFAFC' },
            ]}
        />
    );

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
            <ThemedView style={[styles.container, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
                {/* Modern Sleek Header */}
                <View
                    style={[
                        styles.header,
                        {
                            paddingTop: Math.max(insets.top + 8, 16),
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                            backgroundColor: isDark ? '#08080A' : '#FAFAFC',
                        },
                    ]}
                >
                    <View style={styles.headerLeft}>
                        <TouchableOpacity
                            onPress={handleBack}
                            style={[
                                styles.headerBtn,
                                {
                                    backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                    borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                },
                            ]}
                            activeOpacity={0.7}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            accessibilityLabel="Go back"
                            accessibilityRole="button"
                        >
                            <IconSymbol name="chevron.left" size={20} color={textColor} />
                        </TouchableOpacity>

                        <View style={styles.titleWrap}>
                            <ThemedText style={styles.headerTitle}>Messages</ThemedText>
                            {totalUnreadCount > 0 && (
                                <View style={[styles.unreadBadgePill, { backgroundColor: primaryColor }]}>
                                    <ThemedText style={styles.unreadBadgePillText}>
                                        {totalUnreadCount} new
                                    </ThemedText>
                                </View>
                            )}
                        </View>
                    </View>

                    <TouchableOpacity
                        onPress={navigateToDiscover}
                        style={[
                            styles.headerBtn,
                            {
                                backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                            },
                        ]}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel="New conversation"
                        accessibilityRole="button"
                    >
                        <IconSymbol name="person.badge.plus" size={19} color={textColor} />
                    </TouchableOpacity>
                </View>

                {/* Main Scrollable Content */}
                <ScrollView
                    contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={
                        <RefreshControl
                            refreshing={loading}
                            onRefresh={retryLoad}
                            tintColor={accentColor}
                            colors={[accentColor]}
                        />
                    }
                >
                    <View style={styles.contentWrapper}>
                        {/* Search Capsule */}
                        {user && (
                            <View style={styles.searchSection}>
                                <View
                                    style={[
                                        styles.searchBar,
                                        {
                                            backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                            borderColor: isDark ? '#26262C' : '#EAEAEF',
                                        },
                                    ]}
                                >
                                    <IconSymbol name="magnifyingglass" size={17} color={secondaryText} />
                                    <TextInput
                                        style={[styles.searchInput, { color: textColor }]}
                                        placeholder="Search chats or gym buddies..."
                                        placeholderTextColor={secondaryText}
                                        value={search}
                                        onChangeText={setSearch}
                                        returnKeyType="search"
                                    />
                                    {search.length > 0 && (
                                        <TouchableOpacity
                                            onPress={() => setSearch('')}
                                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                            activeOpacity={0.7}
                                        >
                                            <IconSymbol name="xmark.circle.fill" size={18} color={secondaryText} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            </View>
                        )}

                        {/* Active Buddies / Quick Chat Stories Row */}
                        {user && activeUsers.length > 0 && !search && (
                            <View style={styles.activeUsersSection}>
                                <View style={styles.activeUsersHeader}>
                                    <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                                        QUICK CONNECT
                                    </ThemedText>
                                </View>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.activeUsersScroll}
                                >
                                    {/* Discover Button Avatar Card */}
                                    <TouchableOpacity
                                        style={styles.discoverStoryItem}
                                        onPress={navigateToDiscover}
                                        activeOpacity={0.8}
                                    >
                                        <View
                                            style={[
                                                styles.discoverStoryCircle,
                                                {
                                                    backgroundColor: isDark ? '#16161C' : '#F0F0F5',
                                                    borderColor: isDark ? '#2E2E38' : '#DDE0E8',
                                                },
                                            ]}
                                        >
                                            <IconSymbol name="plus" size={22} color={textColor} />
                                        </View>
                                        <ThemedText style={[styles.activeUserName, { color: secondaryText }]} numberOfLines={1}>
                                            Explore
                                        </ThemedText>
                                    </TouchableOpacity>

                                    {/* Active Contacts */}
                                    {activeUsers.map((item) => {
                                        const firstName = item.user.name.split(' ')[0] || item.user.name;
                                        return (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={styles.activeUserItem}
                                                onPress={() => handleChatPress(item.id)}
                                                activeOpacity={0.8}
                                            >
                                                <View style={styles.activeAvatarWrapper}>
                                                    <View
                                                        style={[
                                                            styles.storyRing,
                                                            {
                                                                borderColor: item.unreadCount > 0 ? primaryColor : (isDark ? '#26262E' : '#E2E4E9'),
                                                                borderWidth: item.unreadCount > 0 ? 2 : 1.5,
                                                            },
                                                        ]}
                                                    >
                                                        <Avatar
                                                            uri={item.user.avatar}
                                                            name={item.user.name}
                                                            size={52}
                                                        />
                                                    </View>
                                                    {item.user.isOnline && (
                                                        <View
                                                            style={[
                                                                styles.onlineDot,
                                                                { borderColor: isDark ? '#08080A' : '#FAFAFC' },
                                                            ]}
                                                        />
                                                    )}
                                                </View>
                                                <ThemedText style={styles.activeUserName} numberOfLines={1}>
                                                    {firstName}
                                                </ThemedText>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                        )}

                        {/* Filter Tabs */}
                        {user && (
                            <View style={styles.filterBar}>
                                <TouchableOpacity
                                    style={[
                                        styles.filterPill,
                                        filter === 'all' && [
                                            styles.filterPillActive,
                                            { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                                        ],
                                        filter !== 'all' && {
                                            backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                            borderColor: isDark ? '#26262C' : '#EAEAEF',
                                            borderWidth: 1,
                                        },
                                    ]}
                                    onPress={() => handleFilterPress('all')}
                                    activeOpacity={0.7}
                                >
                                    <ThemedText
                                        style={[
                                            styles.filterPillText,
                                            filter === 'all' && { color: isDark ? '#000000' : '#FFFFFF' },
                                            filter !== 'all' && { color: secondaryText },
                                        ]}
                                    >
                                        All Chats
                                    </ThemedText>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.filterPill,
                                        filter === 'unread' && [
                                            styles.filterPillActive,
                                            { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                                        ],
                                        filter !== 'unread' && {
                                            backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                            borderColor: isDark ? '#26262C' : '#EAEAEF',
                                            borderWidth: 1,
                                        },
                                    ]}
                                    onPress={() => handleFilterPress('unread')}
                                    activeOpacity={0.7}
                                >
                                    <ThemedText
                                        style={[
                                            styles.filterPillText,
                                            filter === 'unread' && { color: isDark ? '#000000' : '#FFFFFF' },
                                            filter !== 'unread' && { color: secondaryText },
                                        ]}
                                    >
                                        Unread {totalUnreadCount > 0 ? `(${totalUnreadCount})` : ''}
                                    </ThemedText>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.filterPill,
                                        filter === 'online' && [
                                            styles.filterPillActive,
                                            { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                                        ],
                                        filter !== 'online' && {
                                            backgroundColor: isDark ? '#141418' : '#FFFFFF',
                                            borderColor: isDark ? '#26262C' : '#EAEAEF',
                                            borderWidth: 1,
                                        },
                                    ]}
                                    onPress={() => handleFilterPress('online')}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.onlineFilterPillContent}>
                                        <View style={styles.filterDot} />
                                        <ThemedText
                                            style={[
                                                styles.filterPillText,
                                                filter === 'online' && { color: isDark ? '#000000' : '#FFFFFF' },
                                                filter !== 'online' && { color: secondaryText },
                                            ]}
                                        >
                                            Active
                                        </ThemedText>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Conversations Section */}
                        {authLoading || loading ? (
                            renderSkeletonLoader()
                        ) : !user ? (
                            <View style={styles.stateWrapper}>
                                <EmptyState
                                    title="Sign in to view messages"
                                    description="Connect with workout buddies, trainers, and friends once you're signed in."
                                />
                            </View>
                        ) : error ? (
                            <View style={styles.stateWrapper}>
                                <EmptyState
                                    title="Couldn’t load messages"
                                    description={error}
                                    actionLabel="Retry"
                                    onActionPress={retryLoad}
                                />
                            </View>
                        ) : filtered.length === 0 ? (
                            <View style={styles.stateWrapper}>
                                <EmptyState
                                    title={
                                        search.trim()
                                            ? 'No matching chats'
                                            : filter === 'unread'
                                            ? 'No unread messages'
                                            : 'No conversations yet'
                                    }
                                    description={
                                        search.trim()
                                            ? `We couldn't find any chats matching "${search}"`
                                            : filter === 'unread'
                                            ? 'You are all caught up on your conversations!'
                                            : 'Find gym buddies, coaches, and trainers to start planning workouts together.'
                                    }
                                    actionLabel={
                                        search.trim()
                                            ? 'Clear Search'
                                            : filter === 'unread'
                                            ? 'View All Chats'
                                            : 'Find Workout Partners'
                                    }
                                    onActionPress={
                                        search.trim()
                                            ? () => setSearch('')
                                            : filter === 'unread'
                                            ? () => setFilter('all')
                                            : navigateToDiscover
                                    }
                                />
                            </View>
                        ) : (
                            <View style={styles.conversationsList}>
                                {filtered.map((conv) => {
                                    const hasUnread = conv.unreadCount > 0;
                                    const isPhotoMsg = conv.lastMessage.startsWith('📷');
                                    const isStoryMsg = conv.lastMessage.startsWith('📖');

                                    return (
                                        <TouchableOpacity
                                            key={conv.id}
                                            activeOpacity={0.75}
                                            style={[
                                                styles.convCard,
                                                {
                                                    backgroundColor: hasUnread
                                                        ? (isDark ? '#16161D' : '#F4F7FF')
                                                        : (isDark ? '#111115' : '#FFFFFF'),
                                                    borderColor: hasUnread
                                                        ? (isDark ? 'rgba(255, 94, 58, 0.35)' : 'rgba(0, 102, 255, 0.25)')
                                                        : (isDark ? '#1C1C22' : '#ECECF2'),
                                                },
                                            ]}
                                            onPress={() => handleChatPress(conv.id)}
                                        >
                                            <View style={styles.avatarWrapper}>
                                                <Avatar
                                                    uri={conv.user.avatar}
                                                    name={conv.user.name}
                                                    size={52}
                                                />
                                                {conv.user.isOnline && (
                                                    <View
                                                        style={[
                                                            styles.cardOnlineDot,
                                                            {
                                                                borderColor: hasUnread
                                                                    ? (isDark ? '#16161D' : '#F4F7FF')
                                                                    : (isDark ? '#111115' : '#FFFFFF'),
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
                                                    <ThemedText
                                                        style={[
                                                            styles.timeText,
                                                            { color: hasUnread ? primaryColor : secondaryText },
                                                            hasUnread && { fontWeight: '700' },
                                                        ]}
                                                    >
                                                        {conv.time}
                                                    </ThemedText>
                                                </View>

                                                <View style={styles.convFooter}>
                                                    <View style={styles.previewRow}>
                                                        {isPhotoMsg && (
                                                            <IconSymbol
                                                                name="photo.fill"
                                                                size={14}
                                                                color={hasUnread ? textColor : secondaryText}
                                                                style={{ marginRight: 4 }}
                                                            />
                                                        )}
                                                        {isStoryMsg && (
                                                            <IconSymbol
                                                                name="sparkles"
                                                                size={13}
                                                                color={primaryColor}
                                                                style={{ marginRight: 4 }}
                                                            />
                                                        )}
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
                                                    </View>

                                                    {hasUnread && (
                                                        <View
                                                            style={[
                                                                styles.unreadBadge,
                                                                { backgroundColor: primaryColor },
                                                            ]}
                                                        >
                                                            <ThemedText style={styles.unreadText}>
                                                                {conv.unreadCount}
                                                            </ThemedText>
                                                        </View>
                                                    )}
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 2,
    },
    titleWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    unreadBadgePill: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
    },
    unreadBadgePillText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.2,
    },
    scrollContent: {
        paddingTop: 12,
    },
    contentWrapper: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    searchSection: {
        paddingHorizontal: 16,
        marginBottom: 14,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        height: 46,
        borderRadius: 23,
        borderWidth: 1,
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
    },
    searchInput: {
        flex: 1,
        fontSize: 14.5,
        padding: 0,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    activeUsersSection: {
        marginBottom: 16,
    },
    activeUsersHeader: {
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    sectionHeading: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    activeUsersScroll: {
        paddingHorizontal: 16,
        gap: 14,
    },
    discoverStoryItem: {
        alignItems: 'center',
        width: 62,
    },
    discoverStoryCircle: {
        width: 54,
        height: 54,
        borderRadius: 27,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    activeUserItem: {
        alignItems: 'center',
        width: 62,
    },
    activeAvatarWrapper: {
        position: 'relative',
        marginBottom: 6,
    },
    storyRing: {
        padding: 2,
        borderRadius: 32,
    },
    onlineDot: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: '#10B981',
        borderWidth: 2.5,
    },
    activeUserName: {
        fontSize: 11.5,
        fontWeight: '600',
        textAlign: 'center',
    },
    filterBar: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginBottom: 16,
        gap: 8,
    },
    filterPill: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        minHeight: 34,
        justifyContent: 'center',
        alignItems: 'center',
    },
    filterPillActive: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    filterPillText: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    onlineFilterPillContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    filterDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: '#10B981',
    },
    conversationsList: {
        paddingHorizontal: 16,
        gap: 10,
    },
    convCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        borderWidth: 1,
        padding: 13,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 13,
    },
    cardOnlineDot: {
        position: 'absolute',
        bottom: 1,
        right: 1,
        width: 13,
        height: 13,
        borderRadius: 6.5,
        backgroundColor: '#10B981',
        borderWidth: 2.5,
    },
    convContent: {
        flex: 1,
        justifyContent: 'center',
    },
    convHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    userName: {
        fontSize: 15.5,
        fontWeight: '700',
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
    previewRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        marginRight: 10,
    },
    lastMessage: {
        fontSize: 13.5,
        flex: 1,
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
    stateWrapper: {
        paddingTop: 36,
        paddingHorizontal: 16,
    },
    skeletonContainer: {
        paddingHorizontal: 16,
        gap: 10,
    },
    skeletonCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 20,
        borderWidth: 1,
        padding: 14,
    },
    skeletonAvatar: {
        width: 52,
        height: 52,
        borderRadius: 26,
        marginRight: 14,
    },
    skeletonContent: {
        flex: 1,
        gap: 8,
    },
    skeletonLineLong: {
        height: 14,
        borderRadius: 7,
        width: '65%',
    },
    skeletonLineShort: {
        height: 10,
        borderRadius: 5,
        width: '40%',
    },
});
