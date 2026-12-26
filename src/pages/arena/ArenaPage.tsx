import { ArenaCreate } from './ArenaCreate';
import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { useArenaPage } from './useArenaPage';

export function ArenaPage() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const {
        user,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        challenges,
        challengesError,
        userJoinedIds,
        events,
        eventsError,
        loading,
        refreshing,
        handleRefresh,
    } = useArenaPage();

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');

    const renderSearchBar = () => (
        <View style={[styles.searchContainer, { backgroundColor: cardBg, borderColor: border }]}>
            <IconSymbol name="search" size={18} color={secondaryColor} />
            <TextInput
                placeholder={activeTab === 'challenges' ? 'Search challenges (e.g. 30-Day, Core, Shred)...' : 'Search gym events, meets, workshops...'}
                placeholderTextColor={secondaryColor}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={[styles.searchInput, { color: textColor }]}
            />
            {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <IconSymbol name="xmark" size={16} color={secondaryColor} />
                </TouchableOpacity>
            )}
        </View>
    );

    const renderTabs = () => (
        <View style={[styles.tabBar, { backgroundColor: cardBg, borderColor: border }]}>
            <TouchableOpacity
                style={[
                    styles.tabButton,
                    activeTab === 'challenges' && [styles.activeTabButton, { backgroundColor: primaryColor }],
                ]}
                onPress={() => setActiveTab('challenges')}
                activeOpacity={0.8}
            >
                <IconSymbol
                    name="trophy.fill"
                    size={16}
                    color={activeTab === 'challenges' ? '#FFFFFF' : secondaryColor}
                />
                <ThemedText
                    style={[
                        styles.tabButtonText,
                        { color: activeTab === 'challenges' ? '#FFFFFF' : secondaryColor },
                    ]}
                >
                    Challenges
                </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
                style={[
                    styles.tabButton,
                    activeTab === 'events' && [styles.activeTabButton, { backgroundColor: primaryColor }],
                ]}
                onPress={() => setActiveTab('events')}
                activeOpacity={0.8}
            >
                <IconSymbol
                    name="calendar"
                    size={16}
                    color={activeTab === 'events' ? '#FFFFFF' : secondaryColor}
                />
                <ThemedText
                    style={[
                        styles.tabButtonText,
                        { color: activeTab === 'events' ? '#FFFFFF' : secondaryColor },
                    ]}
                >
                    Events & Meets
                </ThemedText>
            </TouchableOpacity>
        </View>
    );

    const renderChallengesTab = () => {
        if (challengesError && challenges.length === 0) {
            return renderLoadError('Could not load challenges. Check your connection and try again.');
        }

        if (challenges.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <IconSymbol name="trophy.fill" size={40} color={secondaryColor} />
                    <ThemedText style={styles.emptyTitle}>No Challenges Found</ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>
                        {searchQuery ? `No challenges matching "${searchQuery}"` : 'New challenges are being prepared. Check back soon!'}
                    </ThemedText>
                </View>
            );
        }

        return (
            <View style={styles.listContainer}>
                {challenges.map((challenge, idx) => {
                    const isJoined = userJoinedIds.has(challenge.id);
                    return (
                        <Pressable
                            key={challenge.id || idx}
                            style={[styles.challengeCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: challenge.id } })}
                        >
                            <View style={styles.cardHeaderRow}>
                                <View style={[styles.iconBox, { backgroundColor: (challenge.color || primaryColor) + '20' }]}>
                                    <IconSymbol
                                        name={(challenge.icon || 'dumbbell.fill') as IconSymbolName}
                                        size={22}
                                        color={challenge.color || primaryColor}
                                    />
                                </View>
                                <View style={styles.cardHeaderInfo}>
                                    <View style={styles.titleBadgeRow}>
                                        <ThemedText style={styles.challengeTitle} numberOfLines={1}>
                                            {challenge.title}
                                        </ThemedText>
                                        {isJoined && (
                                            <View style={[styles.joinedBadge, { backgroundColor: '#12B76A20' }]}>
                                                <ThemedText style={styles.joinedBadgeText}>JOINED</ThemedText>
                                            </View>
                                        )}
                                    </View>
                                    <ThemedText style={[styles.challengeDays, { color: secondaryColor }]}>
                                        {challenge.gymName ? challenge.gymName + " • " : ""}{challenge.total || 30} Days • {challenge.participants || 0} participants
                                    </ThemedText>
                                </View>
                            </View>

                            {challenge.description ? (
                                <ThemedText style={[styles.challengeDesc, { color: secondaryColor }]} numberOfLines={2}>
                                    {challenge.description}
                                </ThemedText>
                            ) : null}

                            <View style={[styles.cardFooter, { borderTopColor: border }]}>
                                <View style={styles.rulesSummary}>
                                    <IconSymbol name="sparkles" size={14} color={accentColor} />
                                    <ThemedText style={[styles.rulesText, { color: textColor }]}>
                                        {challenge.rules?.length ? `${challenge.rules.length} daily goals` : 'Community Challenge'}
                                    </ThemedText>
                                </View>
                                <View style={[styles.actionBtn, { backgroundColor: isJoined ? badgeBg : primaryColor }]}>
                                    <ThemedText style={[styles.actionBtnText, { color: isJoined ? badgeText : '#FFFFFF' }]}>
                                        {isJoined ? 'View Progress' : 'Join Challenge'}
                                    </ThemedText>
                                </View>
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        );
    };

    const renderEventsTab = () => {
        if (eventsError && events.length === 0) {
            return renderLoadError('Could not load events. Check your connection and try again.');
        }

        if (events.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <IconSymbol name="calendar" size={40} color={secondaryColor} />
                    <ThemedText style={styles.emptyTitle}>No Upcoming Events</ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>
                        {searchQuery ? `No events matching "${searchQuery}"` : 'Gyms have not posted upcoming meets yet. Check back soon!'}
                    </ThemedText>
                </View>
            );
        }

        return (
            <View style={styles.listContainer}>
                {events.map((event, idx) => {
                    const formattedDate = event.startsAt
                        ? new Date(event.startsAt).toLocaleDateString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                          })
                        : 'Upcoming';

                    return (
                        <Pressable
                            key={event.id || idx}
                            style={[styles.eventCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
                        >
                            {event.imageUrl ? (
                                <Image source={{ uri: event.imageUrl }} style={styles.eventImage} />
                            ) : null}

                            <View style={styles.eventBody}>
                                <View style={styles.eventMetaRow}>
                                    <View style={[styles.dateBadge, { backgroundColor: primaryColor + '15' }]}>
                                        <IconSymbol name="calendar" size={12} color={primaryColor} />
                                        <ThemedText style={[styles.dateBadgeText, { color: primaryColor }]}>
                                            {formattedDate}
                                        </ThemedText>
                                    </View>
                                    {event.gymName ? (
                                        <ThemedText style={[styles.gymHost, { color: secondaryColor }]} numberOfLines={1}>
                                            📍 {event.gymName}
                                        </ThemedText>
                                    ) : null}
                                </View>

                                <ThemedText style={styles.eventTitle}>{event.title}</ThemedText>

                                {event.description ? (
                                    <ThemedText style={[styles.eventDesc, { color: secondaryColor }]} numberOfLines={2}>
                                        {event.description}
                                    </ThemedText>
                                ) : null}

                                <View style={[styles.eventFooter, { borderTopColor: border }]}>
                                    <View style={styles.attendeeRow}>
                                        <IconSymbol name="person.2.fill" size={14} color={secondaryColor} />
                                        <ThemedText style={[styles.attendeeText, { color: secondaryColor }]}>
                                            {event.attendeeCount || 0} going • {event.maxCapacity ?? 30} max
                                        </ThemedText>
                                    </View>
                                    <View style={[styles.actionBtn, { backgroundColor: primaryColor }]}>
                                        <ThemedText style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                                            View Details
                                        </ThemedText>
                                    </View>
                                </View>
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        );
    };

    const renderLoadError = (message: string) => (
        <View style={styles.emptyState}>
            <IconSymbol name="xmark.circle.fill" size={40} color="#B42318" />
            <ThemedText style={styles.emptyTitle}>Unable to load</ThemedText>
            <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>{message}</ThemedText>
            <TouchableOpacity
                style={[styles.retryButton, { backgroundColor: primaryColor }]}
                onPress={handleRefresh}
                activeOpacity={0.8}
            >
                <ThemedText style={styles.retryButtonText}>Try again</ThemedText>
            </TouchableOpacity>
        </View>
    );

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={false}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '10%' },
                ]}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={primaryColor} />}
            >
                {/* Arena Header */}
                <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <ThemedText type="title" style={styles.headerTitle}>
                            ARENA
                        </ThemedText>
                        <ThemedText style={[styles.headerSubtitle, { color: secondaryColor }]}>
                            Compete, join challenges & local gym meets
                        </ThemedText>
                    </View>
                    {user && <ArenaCreate key={user.id} userId={user.id} onCreated={tab => {
                        setSearchQuery('');
                        setActiveTab(tab);
                        handleRefresh();
                    }} />}
                </View>

                {/* Tab Switcher */}
                {renderTabs()}

                {/* Search Bar */}
                {renderSearchBar()}

                {loading && !refreshing ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={primaryColor} />
                        <ThemedText style={[styles.loadingText, { color: secondaryColor }]}>
                            Loading Arena...
                        </ThemedText>
                    </View>
                ) : activeTab === 'challenges' ? (
                    renderChallengesTab()
                ) : (
                    renderEventsTab()
                )}
            </ScrollView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: 100,
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    header: {
        flexDirection: "row", alignItems: "center", gap: 10,
        marginBottom: 16,
        paddingTop: 8,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 14,
        marginTop: 2,
    },
    tabBar: {
        flexDirection: 'row',
        padding: 4,
        borderRadius: 14,
        borderWidth: 1,
        marginBottom: 16,
        gap: 6,
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 8,
    },
    activeTabButton: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tabButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 20,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        paddingVertical: 0,
    },
    loadingContainer: {
        paddingVertical: 60,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
    },
    listContainer: {
        gap: 14,
    },
    challengeCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconBox: {
        width: 46,
        height: 46,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardHeaderInfo: {
        flex: 1,
        gap: 2,
    },
    titleBadgeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    challengeTitle: {
        fontSize: 16,
        fontWeight: '800',
        flex: 1,
    },
    joinedBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    joinedBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#12B76A',
    },
    challengeDays: {
        fontSize: 12,
        fontWeight: '600',
    },
    challengeDesc: {
        fontSize: 13,
        lineHeight: 18,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTopWidth: 1,
    },
    rulesSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    rulesText: {
        fontSize: 12,
        fontWeight: '600',
    },
    actionBtn: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 10,
    },
    actionBtnText: {
        fontSize: 12,
        fontWeight: '700',
    },
    eventCard: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
    },
    eventImage: {
        width: '100%',
        height: 140,
    },
    eventBody: {
        padding: 16,
        gap: 10,
    },
    eventMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    dateBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        gap: 4,
    },
    dateBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    gymHost: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    eventTitle: {
        fontSize: 16,
        fontWeight: '800',
    },
    eventDesc: {
        fontSize: 13,
        lineHeight: 18,
    },
    eventFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTopWidth: 1,
        marginTop: 4,
    },
    attendeeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    attendeeText: {
        fontSize: 12,
        fontWeight: '600',
    },
    emptyState: {
        paddingVertical: 60,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 20,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '800',
    },
    emptySubtitle: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    retryButton: {
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 10,
        marginTop: 4,
    },
    retryButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
    },
});
