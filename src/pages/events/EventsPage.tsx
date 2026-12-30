import { formatDistanceKm } from '@/utils/map-coords';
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
    Animated,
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

function FilterLabel({ label, color }: { label: string; color: string }) {
    const [textWidth, setTextWidth] = React.useState(0);
    const [offset] = React.useState(() => new Animated.Value(0));
    const maxWidth = 88;
    const overflow = Math.max(0, textWidth - maxWidth);
    React.useEffect(() => {
        offset.setValue(0);
        if (!overflow) return;
        const animation = Animated.loop(Animated.sequence([
            Animated.delay(900),
            Animated.timing(offset, { toValue: -overflow, duration: Math.max(1200, overflow * 45), useNativeDriver: true }),
            Animated.delay(900),
            Animated.timing(offset, { toValue: 0, duration: Math.max(1200, overflow * 45), useNativeDriver: true }),
        ]));
        animation.start();
        return () => animation.stop();
    }, [offset, overflow]);
    return <View style={{ maxWidth, width: textWidth ? Math.min(textWidth, maxWidth) : maxWidth,
        height: 22, overflow: 'hidden', justifyContent: 'center' }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: 300, opacity: 0 }}>
            <ThemedText style={[styles.filterTriggerText, { color }]}
                onTextLayout={event => setTextWidth(event.nativeEvent.lines[0]?.width ?? 0)}>{label}</ThemedText>
        </View>
        <Animated.View style={{ width: 300, transform: [{ translateX: offset }] }}>
            <ThemedText numberOfLines={1} style={[styles.filterTriggerText, { color }]}>{label}</ThemedText>
        </Animated.View>
    </View>;
}

function dateGroup(value: string) {
    const date = new Date(value);
    const now = new Date();
    const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    if (sameDay(date, now)) return 'Today';
    if (sameDay(date, tomorrow)) return 'Tomorrow';
    return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTimeRange(startsAt?: string | null, endsAt?: string | null) {
    if (!startsAt) return 'Upcoming';
    const start = new Date(startsAt);
    const startTime = start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const weekday = start.toLocaleDateString(undefined, { weekday: 'short' });
    if (!endsAt) return `${weekday} · ${startTime}`;
    const end = new Date(endsAt);
    const endTime = end.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    return `${weekday} · ${startTime} – ${endTime}`;
}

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
        filter,
        setFilter,
        hasMore,
        loadingMore,
        loadMore,
        selectNearby,
        locationMessage,
    } = useEventsPage();

    const [filterOpen, setFilterOpen] = React.useState(false);
    const [editingEvent, setEditingEvent] = React.useState<EditableEvent | null>(null);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const filterLabels = {
        all: 'All',
        today: 'Today',
        week: 'Next 7 days',
        going: 'RSVP',
        created: 'My Events',
        nearby: 'Nearby',
    } as const;

    const renderSearchBar = () => (
        <View style={[styles.searchContainer, { backgroundColor: cardBg, borderColor: border }]}>
            <IconSymbol name="search" size={18} color={secondaryColor} />
            <TextInput
                placeholder="Search events, gyms, locations..."
                placeholderTextColor={secondaryColor}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={[styles.searchInput, { color: textColor }]}
            />
            {searchQuery.length > 0 && (
                <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setSearchQuery('')}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <IconSymbol name="xmark" size={16} color={secondaryColor} />
                </TouchableOpacity>
            )}
        </View>
    );

    const renderLoadError = (message: string) => (
        <View style={styles.emptyState}>
            <View style={[styles.emptyIconCircle, { backgroundColor: '#FEE4E2' }]}>
                <IconSymbol name="xmark.circle.fill" size={28} color="#B42318" />
            </View>
            <ThemedText style={styles.emptyTitle}>Unable to load events</ThemedText>
            <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>{message}</ThemedText>
            <TouchableOpacity
                accessibilityRole="button"
                style={[styles.retryButton, { backgroundColor: primaryColor }]}
                onPress={handleRefresh}
                activeOpacity={0.85}
            >
                <ThemedText style={[styles.retryButtonText, { color: backgroundColor }]}>Try again</ThemedText>
            </TouchableOpacity>
        </View>
    );

    const renderEventCard = (event: (typeof events)[number]) => {
        const startDate = event.startsAt ? new Date(event.startsAt) : null;
        const monthLabel = startDate
            ? startDate.toLocaleDateString(undefined, { month: 'short' }).toUpperCase()
            : 'SOON';
        const dayLabel = startDate ? String(startDate.getDate()) : '•';
        const timeLabel = formatTimeRange(event.startsAt, event.endsAt);
        const hasImages = Boolean(event.imageUrls?.length);
        const attendeeCount = event.attendeeCount || 0;
        const maxCapacity = event.maxCapacity ?? 30;
        const spotsLeft = Math.max(0, maxCapacity - attendeeCount);
        const isFull = attendeeCount >= maxCapacity;
        const isAlmostFull = !isFull && spotsLeft <= 5;
        const fillRatio = Math.min(1, maxCapacity > 0 ? attendeeCount / maxCapacity : 0);
        const isOwner = Boolean(user?.id && event.gymOwnerId === user.id);

        const openEvent = () => {
            router.push({ pathname: '/event/[id]', params: { id: event.id } });
        };

        const dateChipOverlay = (
            <>
                <View style={styles.floatingDateChip} pointerEvents="none">
                    <ThemedText style={styles.floatingDateMonth}>{monthLabel}</ThemedText>
                    <ThemedText style={styles.floatingDateDay}>{dayLabel}</ThemedText>
                </View>
                {event.isAttending ? (
                    <View style={styles.statusOverlayPill} pointerEvents="none">
                        <IconSymbol name="checkmark.circle.fill" size={13} color="#12B76A" />
                        <ThemedText style={styles.statusOverlayText}>Going</ThemedText>
                    </View>
                ) : isFull ? (
                    <View style={styles.statusOverlayPill} pointerEvents="none">
                        <ThemedText style={[styles.statusOverlayText, { color: '#F04438' }]}>Full</ThemedText>
                    </View>
                ) : isAlmostFull ? (
                    <View style={styles.statusOverlayPill} pointerEvents="none">
                        <ThemedText style={[styles.statusOverlayText, { color: '#F79009' }]}>
                            {spotsLeft} left
                        </ThemedText>
                    </View>
                ) : null}
            </>
        );

        return (
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={event.title}
                style={({ pressed }) => [
                    styles.eventCard,
                    { backgroundColor: cardBg, borderColor: border },
                    pressed && styles.eventCardPressed,
                ]}
                onPress={openEvent}
            >
                {hasImages ? (
                    <EventImageCarousel
                        images={event.imageUrls}
                        height={200}
                        thumbnail
                        resizeMode="cover"
                        overlay={dateChipOverlay}
                        onPress={openEvent}
                    />
                ) : null}

                <View style={styles.eventBody}>
                    {/* No-image header with calendar tile */}
                    {!hasImages ? (
                        <View style={styles.noImageHeader}>
                            <View style={[styles.inlineDateTile, { backgroundColor: badgeBg, borderColor: border }]}>
                                <ThemedText style={[styles.inlineDateMonth, { color: secondaryColor }]}>
                                    {monthLabel}
                                </ThemedText>
                                <ThemedText style={[styles.inlineDateDay, { color: textColor }]}>
                                    {dayLabel}
                                </ThemedText>
                            </View>
                            <View style={styles.noImageTitleWrap}>
                                <View style={styles.statusRow}>
                                    {event.isAttending ? (
                                        <View style={[styles.inlinePill, { backgroundColor: '#ECFDF3' }]}>
                                            <IconSymbol name="checkmark.circle.fill" size={12} color="#027A48" />
                                            <ThemedText style={[styles.inlinePillText, { color: '#027A48' }]}>
                                                Going
                                            </ThemedText>
                                        </View>
                                    ) : isFull ? (
                                        <View style={[styles.inlinePill, { backgroundColor: '#FEF3F2' }]}>
                                            <ThemedText style={[styles.inlinePillText, { color: '#B42318' }]}>
                                                Event full
                                            </ThemedText>
                                        </View>
                                    ) : isAlmostFull ? (
                                        <View style={[styles.inlinePill, { backgroundColor: '#FFFAEB' }]}>
                                            <ThemedText style={[styles.inlinePillText, { color: '#B54708' }]}>
                                                {spotsLeft} spots left
                                            </ThemedText>
                                        </View>
                                    ) : null}
                                </View>
                                <ThemedText style={styles.eventTitle} numberOfLines={2}>
                                    {event.title}
                                </ThemedText>
                            </View>
                        </View>
                    ) : (
                        <ThemedText style={styles.eventTitle} numberOfLines={2}>
                            {event.title}
                        </ThemedText>
                    )}

                    {/* Compact host row */}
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
                            style={({ pressed }) => [styles.hostRow, pressed && { opacity: 0.65 }]}
                        >
                            {event.gymImageUrl ? (
                                <MediaImage
                                    source={{ uri: event.gymImageUrl }}
                                    style={styles.hostAvatar}
                                    thumbnail
                                />
                            ) : (
                                <View style={[styles.hostAvatarFallback, { backgroundColor: primaryColor }]}>
                                    <ThemedText style={[styles.hostAvatarInitial, { color: backgroundColor }]}>
                                        {event.gymName.trim().charAt(0).toUpperCase()}
                                    </ThemedText>
                                </View>
                            )}
                            <ThemedText style={[styles.hostName, { color: secondaryColor }]} numberOfLines={1}>
                                {event.gymName}
                            </ThemedText>
                            {event.gymId ? (
                                <IconSymbol name="chevron.right" size={12} color={secondaryColor} />
                            ) : null}
                        </Pressable>
                    ) : null}

                    {/* Structured meta */}
                    <View style={styles.metaStack}>
                        <View style={styles.metaItem}>
                            <IconSymbol name="clock" size={14} color={secondaryColor} />
                            <ThemedText style={[styles.metaText, { color: textColor }]} numberOfLines={1}>
                                {timeLabel}
                            </ThemedText>
                        </View>

                        {(event.location || event.distanceKm !== null) ? (
                            <View style={styles.metaLocationRow}>
                                <View style={[styles.metaItem, { flex: 1 }]}>
                                    <IconSymbol name="location.fill" size={14} color={secondaryColor} />
                                    <ThemedText
                                        style={[styles.metaText, { color: secondaryColor, flexShrink: 1 }]}
                                        numberOfLines={1}
                                    >
                                        {event.location || 'See map for location'}
                                    </ThemedText>
                                </View>
                                {event.distanceKm !== null ? (
                                    <View style={[styles.distanceChip, { backgroundColor: badgeBg, borderColor: border }]}>
                                        <ThemedText style={[styles.distanceText, { color: textColor }]}>
                                            {formatDistanceKm(event.distanceKm)}
                                        </ThemedText>
                                    </View>
                                ) : null}
                            </View>
                        ) : null}
                    </View>

                    {event.description ? (
                        <ThemedText style={[styles.eventDesc, { color: secondaryColor }]} numberOfLines={2}>
                            {event.description}
                        </ThemedText>
                    ) : null}

                    {/* Footer */}
                    <View style={[styles.eventFooter, { borderTopColor: border }]}>
                        <View style={styles.capacityBlock}>
                            <View style={styles.attendeeRow}>
                                <IconSymbol name="person.2.fill" size={14} color={textColor} />
                                <ThemedText style={[styles.attendeeCount, { color: textColor }]}>
                                    {attendeeCount}
                                    <ThemedText style={[styles.attendeeMax, { color: secondaryColor }]}>
                                        {' '}/ {maxCapacity} going
                                    </ThemedText>
                                </ThemedText>
                            </View>
                            <View style={[styles.progressTrack, { backgroundColor: badgeBg }]}>
                                <View
                                    style={[
                                        styles.progressFill,
                                        {
                                            width: `${Math.max(fillRatio > 0 ? 8 : 0, Math.round(fillRatio * 100))}%`,
                                            backgroundColor: isFull ? '#D92D20' : isAlmostFull ? '#F79009' : primaryColor,
                                        },
                                    ]}
                                />
                            </View>
                        </View>

                        <View style={styles.footerActions}>
                            {event.mapUrl ? (
                                <Pressable
                                    accessibilityRole="link"
                                    accessibilityLabel="Open event location in Maps"
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        void Linking.openURL(event.mapUrl!);
                                    }}
                                    hitSlop={6}
                                    style={({ pressed }) => [
                                        styles.iconActionBtn,
                                        { borderColor: border, backgroundColor: cardBg },
                                        pressed && { opacity: 0.7 },
                                    ]}
                                >
                                    <IconSymbol name="map" size={16} color={textColor} />
                                </Pressable>
                            ) : null}
                            {isOwner ? (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={`Edit ${event.title}`}
                                    onPress={(e) => {
                                        e.stopPropagation();
                                        setEditingEvent({
                                            id: event.id,
                                            gymId: event.gymId,
                                            title: event.title,
                                            attendeeCount: event.attendeeCount,
                                            description: event.description,
                                            imageUrl: event.imageUrl,
                                            imageUrls: event.imageUrls,
                                            location: event.location,
                                            mapUrl: event.mapUrl,
                                            startsAt: event.startsAt,
                                            endsAt: event.endsAt,
                                            maxCapacity: event.maxCapacity,
                                        });
                                    }}
                                    hitSlop={6}
                                    style={({ pressed }) => [
                                        styles.iconActionBtn,
                                        { borderColor: border, backgroundColor: cardBg },
                                        pressed && { opacity: 0.7 },
                                    ]}
                                >
                                    <IconSymbol name="pencil" size={15} color={textColor} />
                                </Pressable>
                            ) : null}
                            <View
                                style={[
                                    styles.actionBtn,
                                    event.isAttending
                                        ? { backgroundColor: badgeBg, borderColor: border, borderWidth: 1 }
                                        : { backgroundColor: primaryColor },
                                ]}
                            >
                                {event.isAttending ? (
                                    <IconSymbol name="checkmark" size={13} color={textColor} />
                                ) : null}
                                <ThemedText
                                    style={[
                                        styles.actionBtnText,
                                        { color: event.isAttending ? textColor : backgroundColor },
                                    ]}
                                >
                                    {event.isAttending ? 'Going' : 'Details'}
                                </ThemedText>
                                {!event.isAttending ? (
                                    <IconSymbol name="chevron.right" size={13} color={backgroundColor} />
                                ) : null}
                            </View>
                        </View>
                    </View>
                </View>
            </Pressable>
        );
    };

    const renderEventsList = () => {
        if (eventsError && events.length === 0) {
            return renderLoadError('Could not load events. Check your connection and try again.');
        }

        if (events.length === 0) {
            return (
                <View style={styles.emptyState}>
                    <View style={[styles.emptyIconCircle, { backgroundColor: badgeBg }]}>
                        <IconSymbol name="calendar" size={28} color={secondaryColor} />
                    </View>
                    <ThemedText style={styles.emptyTitle}>
                        {filter === 'going' ? 'No RSVP events' : filter === 'created' ? 'No created events' : 'No Upcoming Events'}
                    </ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>
                        {searchQuery
                            ? `No events matching "${searchQuery}"`
                            : filter !== 'all'
                                ? 'No events match these filters. Try changing your selection.'
                                : 'Gyms have not posted upcoming meets yet. Check back soon!'}
                    </ThemedText>
                </View>
            );
        }

        return (
            <View style={styles.listContainer}>
                {events.map((event, idx) => (
                    <React.Fragment key={event.id}>
                        {filter !== 'nearby' &&
                            (idx === 0 || dateGroup(events[idx - 1].startsAt) !== dateGroup(event.startsAt)) && (
                                <View style={styles.dateGroupHeader}>
                                    <ThemedText style={[styles.dateGroupLabel, { color: secondaryColor }]}>
                                        {dateGroup(event.startsAt).toUpperCase()}
                                    </ThemedText>
                                    <View style={[styles.dateGroupLine, { backgroundColor: border }]} />
                                </View>
                            )}
                        {renderEventCard(event)}
                    </React.Fragment>
                ))}
                {hasMore && (
                    <TouchableOpacity
                        accessibilityRole="button"
                        disabled={loadingMore}
                        onPress={() => void loadMore()}
                        style={[styles.loadMoreBtn, { backgroundColor: badgeBg, borderColor: border }]}
                        activeOpacity={0.8}
                    >
                        <ThemedText style={[styles.loadMoreText, { color: textColor }]}>
                            {loadingMore ? 'Loading…' : 'Load more events'}
                        </ThemedText>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={false}>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                onTouchStart={() => { if (filterOpen) setFilterOpen(false); }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '10%' },
                ]}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={primaryColor} />
                }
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
                    {user && (
                        <EventsCreate
                            key={user.id}
                            userId={user.id}
                            onCreated={() => {
                                setSearchQuery('');
                                handleRefresh();
                            }}
                        />
                    )}
                </View>

                <View style={styles.controlsRow}>
                    <View style={{ flex: 1 }}>{renderSearchBar()}</View>
                    <View style={styles.filterWrap} onTouchStart={event => event.stopPropagation()}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Filter events, selected ${filterLabels[filter]}`}
                            accessibilityState={{ expanded: filterOpen }}
                            onPress={() => setFilterOpen((open) => !open)}
                            style={[
                                styles.filterTrigger,
                                {
                                    borderColor: filter !== 'all' ? primaryColor : border,
                                    backgroundColor: filter !== 'all' ? primaryColor : cardBg,
                                },
                            ]}
                        >
                            <FilterLabel label={filterLabels[filter]} color={filter !== 'all' ? backgroundColor : textColor} />
                            <IconSymbol
                                name="chevron.down"
                                size={15}
                                color={filter !== 'all' ? backgroundColor : secondaryColor}
                            />
                        </Pressable>
                        {filterOpen && (
                            <View
                                style={[
                                    styles.filterMenu,
                                    { borderColor: border, backgroundColor: cardBg },
                                ]}
                            >
                                {(
                                    [
                                        ['all', 'All'],
                                        ['nearby', 'Nearby'],
                                        ['today', 'Today'],
                                        ['week', 'Next 7 days'],
                                        ['going', 'RSVP'],
                                        ['created', 'My Events'],
                                    ] as const
                                )
                                    .filter(([value]) => (value !== 'going' && value !== 'created') || !!user)
                                    .map(([value, label]) => {
                                        const selected = filter === value;
                                        return (
                                            <Pressable
                                                key={value}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected }}
                                                style={[
                                                    styles.filterOption,
                                                    selected && { backgroundColor: badgeBg },
                                                ]}
                                                onPress={() => {
                                                    setFilterOpen(false);
                                                    if (value === 'nearby') void selectNearby();
                                                    else setFilter(value);
                                                }}
                                            >
                                                <ThemedText
                                                    style={[
                                                        styles.filterOptionText,
                                                        {
                                                            color: textColor,
                                                            fontWeight: selected ? '700' : '500',
                                                        },
                                                    ]}
                                                >
                                                    {label}
                                                </ThemedText>
                                                {selected ? (
                                                    <IconSymbol name="checkmark" size={14} color={textColor} />
                                                ) : null}
                                            </Pressable>
                                        );
                                    })}
                            </View>
                        )}
                    </View>
                </View>

                {!!locationMessage && (
                    <ThemedText accessibilityRole="alert" style={[styles.locationAlert, { color: secondaryColor }]}>
                        {locationMessage}
                    </ThemedText>
                )}

                {filter === 'nearby' && hasMore && !eventsError && <View style={styles.loadingContainer}>
                    <ActivityIndicator color={primaryColor} />
                    <ThemedText style={{ color: secondaryColor }}>Finding nearby events�</ThemedText>
                </View>}
                {loadingMore && filter !== 'nearby' && <ActivityIndicator color={primaryColor} style={{ marginVertical: 10 }} />}
                {eventsError && events.length > 0 && (
                    <TouchableOpacity onPress={handleRefresh} style={styles.inlineRetry}>
                        <ThemedText type="link">Could not load more events. Tap to retry.</ThemedText>
                    </TouchableOpacity>
                )}
                {loading && !refreshing ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={primaryColor} />
                        <ThemedText style={[styles.loadingText, { color: secondaryColor }]}>
                            Loading events…
                        </ThemedText>
                    </View>
                ) : filter === 'nearby' && hasMore && !eventsError ? null : (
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
        marginBottom: 14,
        paddingTop: 8,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 13.5,
        marginTop: 2,
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16,
        zIndex: 10,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        paddingVertical: 0,
    },
    filterWrap: {
        position: 'relative',
        zIndex: 20,
    },
    filterTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 46,
    },
    filterTriggerText: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    filterMenu: {
        position: 'absolute',
        right: 0,
        top: 52,
        minWidth: 164,
        zIndex: 30,
        elevation: 8,
        borderWidth: 1,
        borderRadius: 14,
        paddingVertical: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
    },
    filterOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        minHeight: 44,
    },
    filterOptionText: {
        fontSize: 14,
    },
    locationAlert: {
        fontSize: 13,
        marginBottom: 10,
    },
    inlineRetry: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    loadingContainer: {
        paddingVertical: 64,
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
    dateGroupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 6,
        marginBottom: 2,
    },
    dateGroupLabel: {
        fontSize: 11.5,
        fontWeight: '800',
        letterSpacing: 0.9,
    },
    dateGroupLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
    },
    eventCard: {
        borderRadius: 18,
        borderWidth: 1,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 2,
    },
    eventCardPressed: {
        opacity: 0.95,
        transform: [{ scale: 0.992 }],
    },
    floatingDateChip: {
        position: 'absolute',
        top: 12,
        left: 12,
        minWidth: 46,
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 12,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 6,
        elevation: 3,
    },
    floatingDateMonth: {
        fontSize: 9.5,
        fontWeight: '800',
        letterSpacing: 0.7,
        color: '#525252',
        lineHeight: 11,
    },
    floatingDateDay: {
        fontSize: 18,
        fontWeight: '900',
        color: '#111111',
        lineHeight: 20,
    },
    statusOverlayPill: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        backgroundColor: 'rgba(17,17,17,0.78)',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    statusOverlayText: {
        color: '#FFFFFF',
        fontSize: 11.5,
        fontWeight: '700',
    },
    eventBody: {
        padding: 15,
        gap: 10,
    },
    noImageHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    inlineDateTile: {
        width: 52,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    inlineDateMonth: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.7,
        lineHeight: 12,
    },
    inlineDateDay: {
        fontSize: 20,
        fontWeight: '900',
        lineHeight: 22,
    },
    noImageTitleWrap: {
        flex: 1,
        gap: 4,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    inlinePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    inlinePillText: {
        fontSize: 11,
        fontWeight: '700',
    },
    eventTitle: {
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.3,
        lineHeight: 23,
    },
    hostRow: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 7,
        maxWidth: '100%',
    },
    hostAvatar: {
        width: 22,
        height: 22,
        borderRadius: 11,
    },
    hostAvatarFallback: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    hostAvatarInitial: {
        fontSize: 10.5,
        fontWeight: '800',
    },
    hostName: {
        fontSize: 13,
        fontWeight: '600',
        flexShrink: 1,
    },
    metaStack: {
        gap: 5,
    },
    metaLocationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaText: {
        fontSize: 13,
        fontWeight: '500',
    },
    distanceChip: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        borderWidth: 1,
    },
    distanceText: {
        fontSize: 11,
        fontWeight: '700',
    },
    eventDesc: {
        fontSize: 13.5,
        lineHeight: 19,
    },
    eventFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        marginTop: 2,
        gap: 12,
    },
    capacityBlock: {
        flex: 1,
        gap: 6,
        maxWidth: 148,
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
    iconActionBtn: {
        width: 38,
        height: 38,
        borderRadius: 999,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 9,
        paddingHorizontal: 15,
        borderRadius: 999,
        minHeight: 38,
    },
    actionBtnText: {
        fontSize: 13,
        fontWeight: '700',
    },
    loadMoreBtn: {
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 46,
        marginTop: 4,
    },
    loadMoreText: {
        fontSize: 14,
        fontWeight: '700',
    },
    emptyState: {
        paddingVertical: 64,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 24,
    },
    emptyIconCircle: {
        width: 60,
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    emptyTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    emptySubtitle: {
        fontSize: 13.5,
        textAlign: 'center',
        lineHeight: 20,
    },
    retryButton: {
        paddingHorizontal: 20,
        minHeight: 44,
        justifyContent: 'center',
        borderRadius: 12,
        marginTop: 6,
    },
    retryButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
});
