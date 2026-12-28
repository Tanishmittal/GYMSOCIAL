import { EventImageCarousel } from './EventImageCarousel';
import { EditableEvent, EventFormModal, EventsCreate } from './EventsCreate';
import { IconSymbol } from '@/elements/icon-symbol';
import { MediaImage } from '@/elements/media-image';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Linking,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { useEventsPage } from './useEventsPage';

export function EventsPage() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const {
        user,
        searchQuery,
        setSearchQuery,
        events,
        eventsError,
        loading,
        refreshing,
        handleRefresh,
    } = useEventsPage();

    const [editingEvent, setEditingEvent] = React.useState<EditableEvent | null>(null);
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');

    const renderSearchBar = () => (
        <View style={[styles.searchContainer, { backgroundColor: cardBg, borderColor: border }]}>
            <IconSymbol name="search" size={18} color={secondaryColor} />
            <TextInput
                placeholder="Search gym events, meets, workshops..."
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

    const renderEventsList = () => {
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
                    const startDate = event.startsAt ? new Date(event.startsAt) : null;
                    const monthLabel = startDate
                        ? startDate.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()
                        : 'SOON';
                    const dayLabel = startDate ? String(startDate.getDate()) : '•';
                    const formattedTime = startDate
                        ? startDate.toLocaleDateString(undefined, {
                              weekday: 'short',
                              hour: 'numeric',
                              minute: '2-digit',
                          })
                        : 'Upcoming';
                    const hasImages = Boolean(event.imageUrls?.length);
                    const attendeeCount = event.attendeeCount || 0;
                    const maxCapacity = event.maxCapacity ?? 30;
                    const fillRatio = Math.min(1, maxCapacity > 0 ? attendeeCount / maxCapacity : 0);

                    const dateChipOverlay = (
                        <View style={styles.floatingDateChip} pointerEvents="none">
                            <ThemedText style={styles.floatingDateMonth}>{monthLabel}</ThemedText>
                            <ThemedText style={styles.floatingDateDay}>{dayLabel}</ThemedText>
                        </View>
                    );

                    return (
                        <Pressable
                            key={event.id || idx}
                            style={({ pressed }) => [
                                styles.eventCard,
                                { backgroundColor: cardBg, borderColor: border },
                                pressed && { opacity: 0.96, transform: [{ scale: 0.992 }] },
                            ]}
                            onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
                        >
                            {hasImages ? (
                                <EventImageCarousel
                                    images={event.imageUrls}
                                    height={260}
                                    thumbnail
                                    resizeMode="contain"
                                    overlay={dateChipOverlay}
                                    onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
                                />
                            ) : null}

                            <View style={styles.eventBody}>
                                {event.gymName ? (
                                    <Pressable
                                        accessibilityRole="link"
                                        accessibilityLabel={`View ${event.gymName} profile`}
                                        disabled={!event.gymId}
                                        hitSlop={6}
                                        onPress={(e) => {
                                            e.stopPropagation();
                                            if (event.gymId) {
                                                router.push({ pathname: '/gym/[id]', params: { id: event.gymId } });
                                            }
                                        }}
                                        style={({ pressed }) => [styles.hostRow, pressed && { opacity: 0.7 }]}
                                    >
                                        {event.gymImageUrl ? (
                                            <MediaImage
                                                source={{ uri: event.gymImageUrl }}
                                                style={styles.hostAvatar}
                                                thumbnail
                                            />
                                        ) : (
                                            <View style={[styles.hostAvatarFallback, { backgroundColor: primaryColor }]}>
                                                <ThemedText style={styles.hostAvatarInitial}>
                                                    {event.gymName.trim().charAt(0).toUpperCase()}
                                                </ThemedText>
                                            </View>
                                        )}
                                        <ThemedText style={[styles.hostLabel, { color: secondaryColor }]} numberOfLines={1}>
                                            Posted by{' '}
                                            <ThemedText style={[styles.hostName, { color: textColor }]}>
                                                {event.gymName}
                                            </ThemedText>
                                        </ThemedText>
                                        {event.gymId ? (
                                            <IconSymbol name="chevron.right" size={12} color={secondaryColor} />
                                        ) : null}
                                    </Pressable>
                                ) : null}

                                <View style={styles.eventHeaderRow}>
                                    <View style={styles.eventHeaderText}>
                                        {!hasImages && (
                                            <View style={[styles.inlineDateBadge, { backgroundColor: primaryColor + '12' }]}>
                                                <IconSymbol name="calendar" size={12} color={primaryColor} />
                                                <ThemedText style={[styles.inlineDateText, { color: primaryColor }]}>
                                                    {monthLabel} {dayLabel} • {formattedTime}
                                                </ThemedText>
                                            </View>
                                        )}
                                        <ThemedText style={styles.eventTitle} numberOfLines={2}>
                                            {event.title}
                                        </ThemedText>
                                        <View style={styles.metaStack}>
                                            {hasImages && (
                                                <View style={styles.metaItem}>
                                                    <IconSymbol name="clock" size={13} color={secondaryColor} />
                                                    <ThemedText style={[styles.metaText, { color: secondaryColor }]}>
                                                        {formattedTime}
                                                    </ThemedText>
                                                </View>
                                            )}
                                            {event.location ? (
                                                <View style={styles.metaItem}>
                                                    <IconSymbol name="location.fill" size={13} color={secondaryColor} />
                                                    <ThemedText
                                                        style={[styles.metaText, { color: secondaryColor, flexShrink: 1 }]}
                                                        numberOfLines={1}
                                                    >
                                                        {event.location}
                                                    </ThemedText>
                                                </View>
                                            ) : null}
                                            {event.mapUrl ? (
                                                <Pressable
                                                    accessibilityRole="link"
                                                    accessibilityLabel="Open event location in Maps"
                                                    hitSlop={6}
                                                    onPress={(e) => {
                                                        e.stopPropagation();
                                                        void Linking.openURL(event.mapUrl);
                                                    }}
                                                    style={({ pressed }) => [styles.mapLinkRow, pressed && { opacity: 0.7 }]}
                                                >
                                                    <IconSymbol name="map" size={12} color={primaryColor} />
                                                    <ThemedText style={[styles.mapLinkText, { color: primaryColor }]}>
                                                        Open in Maps
                                                    </ThemedText>
                                                </Pressable>
                                            ) : null}
                                        </View>
                                    </View>
                                </View>

                                {event.description ? (
                                    <ThemedText style={[styles.eventDesc, { color: secondaryColor }]} numberOfLines={2}>
                                        {event.description}
                                    </ThemedText>
                                ) : null}

                                <View style={[styles.eventFooter, { borderTopColor: border }]}>
                                    <View style={styles.capacityBlock}>
                                        <View style={styles.attendeeRow}>
                                            <IconSymbol name="person.2.fill" size={14} color={textColor} />
                                            <ThemedText style={[styles.attendeeCount, { color: textColor }]}>
                                                {attendeeCount}
                                            </ThemedText>
                                            <ThemedText style={[styles.attendeeMax, { color: secondaryColor }]}>
                                                / {maxCapacity} going
                                            </ThemedText>
                                        </View>
                                        <View style={[styles.progressTrack, { backgroundColor: border }]}>
                                            <View
                                                style={[
                                                    styles.progressFill,
                                                    {
                                                        width: `${Math.max(fillRatio > 0 ? 8 : 0, Math.round(fillRatio * 100))}%`,
                                                        backgroundColor: primaryColor,
                                                    },
                                                ]}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.footerActions}>
                                        {user?.id && event.gymOwnerId === user.id && (
                                            <Pressable
                                                accessibilityRole="button"
                                                accessibilityLabel={`Edit ${event.title}`}
                                                onPress={(e) => {
                                                    e.stopPropagation();
                                                    setEditingEvent({
                                                        id: event.id,
                                                        gymId: event.gymId,
                                                        title: event.title,
                                                        description: event.description,
                                                        imageUrl: event.imageUrl,
                                                        imageUrls: event.imageUrls,
                                                        location: event.location,
                                                        mapUrl: event.mapUrl,
                                                        startsAt: event.startsAt,
                                                        maxCapacity: event.maxCapacity,
                                                    });
                                                }}
                                                hitSlop={8}
                                                style={[styles.editBtn, { borderColor: border }]}
                                            >
                                                <IconSymbol name="pencil" size={15} color={textColor} />
                                            </Pressable>
                                        )}
                                        <View style={[styles.actionBtn, { backgroundColor: primaryColor }]}>
                                            <ThemedText style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                                                View Details
                                            </ThemedText>
                                            <IconSymbol name="chevron.right" size={13} color="#FFFFFF" />
                                        </View>
                                    </View>
                                </View>
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        );
    };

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
                <View style={styles.header}>
                    <View style={{ flex: 1 }}>
                        <ThemedText type="title" style={styles.headerTitle}>
                            EVENTS
                        </ThemedText>
                        <ThemedText style={[styles.headerSubtitle, { color: secondaryColor }]}>
                            Local gym meets, workshops & community sessions
                        </ThemedText>
                    </View>
                    {user && <EventsCreate key={user.id} userId={user.id} onCreated={() => {
                        setSearchQuery('');
                        handleRefresh();
                    }} />}
                </View>

                {renderSearchBar()}

                {loading && !refreshing ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={primaryColor} />
                        <ThemedText style={[styles.loadingText, { color: secondaryColor }]}>
                            Loading Events...
                        </ThemedText>
                    </View>
                ) : (
                    renderEventsList()
                )}
            </ScrollView>
            {editingEvent && user && (
                <EventFormModal
                    userId={user.id}
                    event={editingEvent}
                    close={() => setEditingEvent(null)}
                    onSaved={handleRefresh}
                />
            )}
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
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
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
        gap: 18,
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 999,
        minHeight: 38,
    },
    actionBtnText: {
        fontSize: 13,
        fontWeight: '700',
    },
    editBtn: {
        width: 38,
        height: 38,
        borderRadius: 999,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    eventCard: {
        borderRadius: 20,
        borderWidth: 1,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
    },
    floatingDateChip: {
        position: 'absolute',
        top: 12,
        left: 12,
        minWidth: 48,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 4,
        elevation: 2,
    },
    floatingDateMonth: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.6,
        color: '#4B5563',
        lineHeight: 12,
    },
    floatingDateDay: {
        fontSize: 18,
        fontWeight: '900',
        color: '#111827',
        lineHeight: 20,
    },
    eventBody: {
        padding: 16,
        gap: 10,
    },
    hostRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    hostAvatar: {
        width: 24,
        height: 24,
        borderRadius: 12,
    },
    hostAvatarFallback: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    hostAvatarInitial: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '800',
    },
    hostLabel: {
        fontSize: 12.5,
        fontWeight: '500',
        flexShrink: 1,
    },
    hostName: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    eventHeaderRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
    },
    eventHeaderText: {
        flex: 1,
        gap: 6,
    },
    inlineDateBadge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 999,
        gap: 5,
        marginBottom: 2,
    },
    inlineDateText: {
        fontSize: 11,
        fontWeight: '700',
    },
    eventTitle: {
        fontSize: 19,
        fontWeight: '800',
        letterSpacing: -0.3,
        lineHeight: 24,
    },
    metaStack: {
        gap: 4,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    metaText: {
        fontSize: 12.5,
        fontWeight: '600',
    },
    mapLinkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        paddingVertical: 2,
    },
    mapLinkText: {
        fontSize: 12,
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
    eventDesc: {
        fontSize: 13.5,
        lineHeight: 20,
    },
    eventFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        marginTop: 2,
        gap: 12,
    },
    capacityBlock: {
        flex: 1,
        gap: 6,
        maxWidth: 150,
    },
    attendeeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    attendeeCount: {
        fontSize: 13,
        fontWeight: '800',
    },
    attendeeMax: {
        fontSize: 12,
        fontWeight: '500',
    },
    progressTrack: {
        height: 4,
        borderRadius: 999,
        overflow: 'hidden',
        width: '100%',
    },
    progressFill: {
        height: '100%',
        borderRadius: 999,
    },
    footerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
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
