import { EventImageCarousel } from '@/pages/events/EventImageCarousel';
import { IconSymbol } from '@/elements/icon-symbol';
import { MediaImage } from '@/elements/media-image';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { cancelEventReminder, hasEventReminder, scheduleEventReminder } from '@/services/event-reminders';
import { EventService } from '@/services/event.service';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Linking,
    ScrollView,
    Share,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface EventDetail {
    id: string;
    gymId: string | null;
    title: string;
    description: string;
    imageUrl: string | null;
    imageUrls: string[];
    startsAt: string;
    endsAt: string | null;
    location: string | null;
    mapUrl: string | null;
    maxCapacity: number;
    gymName: string;
    gymImageUrl: string;
    attendeeCount: number;
    attendees: { id: string; avatar: string; name: string }[];
    isAttending: boolean;
}

const formatEventDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });

const formatEventTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function getInitials(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return 'M';
    const parts = trimmed.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return trimmed.charAt(0).toUpperCase();
}

export function EventDetailPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { user } = useAuth();
    const insets = useSafeAreaInsets();

    const [event, setEvent] = useState<EventDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [revision, setRevision] = useState(0);
    const [isToggling, setIsToggling] = useState(false);
    const [showAttendees, setShowAttendees] = useState(false);
    const [reminder, setReminder] = useState(false);
    const [reminderBusy, setReminderBusy] = useState(false);
    const [now, setNow] = useState(() => Date.now());

    const backgroundColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');

    useEffect(() => {
        if (!id) return;

        const load = async () => {
            setLoading(true);
            setLoadError(false);
            try {
                const { data, error } = await EventService.getEvent(id as string, user?.id);
                setNow(Date.now());
                setEvent(data ?? null);
                setLoadError(!!error && error.message !== 'Event not found');
            } catch {
                setEvent(null);
                setLoadError(true);
            } finally {
                setLoading(false);
            }
        };

        void load();
    }, [id, user?.id, revision]);

    useEffect(() => {
        if (!user?.id || !id) return;
        let active = true;
        void hasEventReminder(user.id, String(id))
            .then((value) => {
                if (active) setReminder(value);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [user?.id, id]);

    const toggleReminder = async () => {
        if (!user || !event || reminderBusy) return;
        setReminderBusy(true);
        try {
            if (reminder) await cancelEventReminder(user.id, event.id);
            else await scheduleEventReminder(user.id, event);
            setReminder(!reminder);
        } catch (error) {
            Alert.alert('Reminder', error instanceof Error ? error.message : 'Could not update reminder.');
        } finally {
            setReminderBusy(false);
        }
    };

    const handleShare = () => {
        if (!event) return;
        void Share.share({
            message: `${event.title} | ${formatEventDate(event.startsAt)} | ${formatEventTime(event.startsAt)}\n${event.location || ''}\ngymsocial://event/${event.id}`,
        }).catch(() => {});
    };

    const handleAddToCalendar = () => {
        if (!event) return;
        const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        const start = new Date(event.startsAt);
        const end = event.endsAt ? new Date(event.endsAt) : new Date(start.getTime() + 3600000);
        const query = new URLSearchParams({
            action: 'TEMPLATE',
            text: event.title,
            dates: `${stamp(start)}/${stamp(end)}`,
            details: event.description || '',
            location: event.location || '',
        });
        void Linking.openURL(`https://calendar.google.com/calendar/render?${query}`).catch(() =>
            Alert.alert('Calendar', 'Could not open Google Calendar.'),
        );
    };

    const handleRSVP = async () => {
        if (!event || !user) return;
        setIsToggling(true);
        try {
            const { error } = await EventService.toggleRSVP(event.id, user.id);
            if (error) {
                Alert.alert(
                    'RSVP failed',
                    error.message === 'Event is full' ? 'This event is full.' : 'Please try again.',
                );
                return;
            }
            if (event.isAttending) {
                await cancelEventReminder(user.id, event.id).catch(() => {});
                setReminder(false);
            }
            const { data } = await EventService.getEvent(event.id, user.id);
            if (data) setEvent(data);
            else setRevision((v) => v + 1);
        } catch {
            Alert.alert('RSVP', 'Could not confirm the change. Refresh the event before trying again.');
            setRevision((v) => v + 1);
        } finally {
            setIsToggling(false);
        }
    };

    const onPressRsvp = () => {
        if (!event) return;
        if (!user) {
            router.push('/(auth)/login');
            return;
        }
        if (event.isAttending) {
            Alert.alert('Cancel RSVP?', 'Your spot will become available to others.', [
                { text: 'Keep RSVP', style: 'cancel' },
                { text: 'Cancel RSVP', style: 'destructive', onPress: () => void handleRSVP() },
            ]);
        } else {
            void handleRSVP();
        }
    };

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={primaryColor} />
                <ThemedText style={[styles.loadingLabel, { color: secondaryColor }]}>
                    Loading event…
                </ThemedText>
            </ThemedView>
        );
    }

    if (!event) {
        return (
            <ThemedView style={styles.container}>
                <ScreenHeader title="Event" leftAction="back" />
                <View style={[styles.center, styles.stateWrap]}>
                    <View style={[styles.stateIconCircle, { backgroundColor: badgeBg }]}>
                        <IconSymbol
                            name={loadError ? 'xmark.circle.fill' : 'calendar'}
                            size={30}
                            color={loadError ? '#B42318' : secondaryColor}
                        />
                    </View>
                    <ThemedText style={styles.stateTitle}>
                        {loadError ? 'Could not load event' : 'Event not found'}
                    </ThemedText>
                    <ThemedText style={[styles.stateSubtitle, { color: secondaryColor }]}>
                        {loadError
                            ? 'Check your connection and try again.'
                            : 'This event may have been removed or cancelled.'}
                    </ThemedText>
                    <View style={styles.stateButtons}>
                        {loadError && (
                            <TouchableOpacity
                                accessibilityRole="button"
                                style={[styles.statePrimaryBtn, { backgroundColor: primaryColor }]}
                                onPress={() => setRevision((v) => v + 1)}
                            >
                                <ThemedText style={[styles.statePrimaryText, { color: backgroundColor }]}>
                                    Try again
                                </ThemedText>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            accessibilityRole="button"
                            style={[styles.stateSecondaryBtn, { borderColor, backgroundColor: cardBg }]}
                            onPress={() => router.back()}
                        >
                            <ThemedText style={[styles.stateSecondaryText, { color: textColor }]}>
                                Go back
                            </ThemedText>
                        </TouchableOpacity>
                    </View>
                </View>
            </ThemedView>
        );
    }

    const isFull = event.attendeeCount >= event.maxCapacity;
    const spotsLeft = Math.max(0, event.maxCapacity - event.attendeeCount);
    const isAlmostFull = !isFull && spotsLeft <= 10;
    const ended = new Date(event.endsAt || event.startsAt).getTime() < now;
    const canSetReminder = event.isAttending && new Date(event.startsAt).getTime() > now;
    const fillRatio = Math.min(1, event.maxCapacity > 0 ? event.attendeeCount / event.maxCapacity : 0);

    const footerLabel = ended
        ? 'Event ended'
        : event.isAttending
            ? "You're going"
            : isFull
                ? 'Event full'
                : `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left`;

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Event Details"
                leftAction={{ icon: 'chevron.left', onPress: () => router.back(), accessibilityLabel: 'Go back' }}
                rightActions={[
                    {
                        icon: 'square.and.arrow.up',
                        onPress: handleShare,
                        accessibilityLabel: 'Share event',
                    },
                ]}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 20 }}
            >
                {/* Hero Image */}
                {event.imageUrls.length > 0 ? (
                    <EventImageCarousel images={event.imageUrls} height={290} resizeMode="cover" />
                ) : (
                    <View style={[styles.heroFallback, { backgroundColor: badgeBg, borderBottomColor: borderColor }]}>
                        <View style={[styles.heroFallbackIcon, { backgroundColor: cardBg, borderColor }]}>
                            <IconSymbol name="calendar" size={40} color={secondaryColor} />
                        </View>
                        <ThemedText style={[styles.heroFallbackDate, { color: secondaryColor }]}>
                            {formatEventDate(event.startsAt)}
                        </ThemedText>
                    </View>
                )}

                <View style={styles.content}>
                    {/* Status Pills */}
                    <View style={styles.badgesRow}>
                        {ended ? (
                            <View style={[styles.statusBadge, { backgroundColor: badgeBg, borderColor }]}>
                                <ThemedText style={[styles.statusBadgeText, { color: secondaryColor }]}>
                                    Ended
                                </ThemedText>
                            </View>
                        ) : event.isAttending ? (
                            <View style={[styles.statusBadge, { backgroundColor: '#ECFDF3', borderColor: '#ABEFC6' }]}>
                                <IconSymbol name="checkmark.circle.fill" size={13} color="#027A48" />
                                <ThemedText style={[styles.statusBadgeText, { color: '#027A48' }]}>
                                    You&apos;re going
                                </ThemedText>
                            </View>
                        ) : (
                            <View style={[styles.statusBadge, { backgroundColor: badgeBg, borderColor }]}>
                                <ThemedText style={[styles.statusBadgeText, { color: textColor }]}>
                                    Upcoming
                                </ThemedText>
                            </View>
                        )}

                        {!ended && isFull ? (
                            <View style={[styles.statusBadge, { backgroundColor: '#FEF3F2', borderColor: '#FECDCA' }]}>
                                <ThemedText style={[styles.statusBadgeText, { color: '#B42318' }]}>
                                    Event full
                                </ThemedText>
                            </View>
                        ) : !ended && isAlmostFull ? (
                            <View style={[styles.statusBadge, { backgroundColor: '#FFFAEB', borderColor: '#FEDF89' }]}>
                                <ThemedText style={[styles.statusBadgeText, { color: '#B54708' }]}>
                                    {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
                                </ThemedText>
                            </View>
                        ) : null}
                    </View>

                    {/* Title */}
                    <ThemedText style={styles.title}>{event.title}</ThemedText>

                    {/* Host Card */}
                    {event.gymName ? (
                        <TouchableOpacity
                            accessibilityRole="link"
                            accessibilityLabel={`View ${event.gymName} profile`}
                            disabled={!event.gymId}
                            activeOpacity={0.75}
                            onPress={() => {
                                if (event.gymId) {
                                    router.push({ pathname: '/gym/[id]', params: { id: event.gymId } });
                                }
                            }}
                            style={[styles.hostCard, { backgroundColor: cardBg, borderColor }]}
                        >
                            {event.gymImageUrl ? (
                                <MediaImage
                                    source={{ uri: event.gymImageUrl }}
                                    style={styles.gymAvatar}
                                    thumbnail
                                />
                            ) : (
                                <View style={[styles.gymAvatarFallback, { backgroundColor: primaryColor }]}>
                                    <ThemedText style={[styles.gymAvatarInitial, { color: backgroundColor }]}>
                                        {event.gymName.trim().charAt(0).toUpperCase()}
                                    </ThemedText>
                                </View>
                            )}
                            <View style={{ flex: 1 }}>
                                <ThemedText style={[styles.hostLabel, { color: secondaryColor }]}>
                                    Hosted by
                                </ThemedText>
                                <ThemedText style={[styles.gymNameBold, { color: textColor }]} numberOfLines={1}>
                                    {event.gymName}
                                </ThemedText>
                            </View>
                            {event.gymId ? (
                                <IconSymbol name="chevron.right" size={16} color={secondaryColor} />
                            ) : null}
                        </TouchableOpacity>
                    ) : null}

                    {/* Quick Actions */}
                    <View style={styles.quickActionsRow}>
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel="Add to Google Calendar"
                            activeOpacity={0.75}
                            onPress={handleAddToCalendar}
                            style={[styles.quickActionBtn, { backgroundColor: cardBg, borderColor }]}
                        >
                            <IconSymbol name="calendar" size={17} color={textColor} />
                            <ThemedText style={[styles.quickActionText, { color: textColor }]}>
                                Calendar
                            </ThemedText>
                        </TouchableOpacity>

                        {canSetReminder ? (
                            <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityLabel={reminder ? 'Remove 30-minute reminder' : 'Set 30-minute reminder'}
                                disabled={reminderBusy}
                                activeOpacity={0.75}
                                onPress={() => void toggleReminder()}
                                style={[
                                    styles.quickActionBtn,
                                    reminder
                                        ? { backgroundColor: primaryColor, borderColor: primaryColor }
                                        : { backgroundColor: cardBg, borderColor },
                                ]}
                            >
                                {reminderBusy ? (
                                    <ActivityIndicator size="small" color={reminder ? backgroundColor : textColor} />
                                ) : (
                                    <IconSymbol
                                        name="bell.fill"
                                        size={17}
                                        color={reminder ? backgroundColor : textColor}
                                    />
                                )}
                                <ThemedText
                                    style={[
                                        styles.quickActionText,
                                        { color: reminder ? backgroundColor : textColor },
                                    ]}
                                >
                                    {reminder ? 'Reminder On' : 'Remind Me'}
                                </ThemedText>
                            </TouchableOpacity>
                        ) : null}

                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel="Share event"
                            activeOpacity={0.75}
                            onPress={handleShare}
                            style={[styles.quickActionBtn, { backgroundColor: cardBg, borderColor }]}
                        >
                            <IconSymbol name="square.and.arrow.up" size={17} color={textColor} />
                            <ThemedText style={[styles.quickActionText, { color: textColor }]}>
                                Share
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    {/* Structured Info Card */}
                    <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.infoRow}>
                            <View style={[styles.infoIconBox, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="calendar" size={18} color={textColor} />
                            </View>
                            <View style={styles.infoTextWrap}>
                                <ThemedText style={[styles.infoPrimary, { color: textColor }]}>
                                    {formatEventDate(event.startsAt)}
                                </ThemedText>
                                <ThemedText style={[styles.infoSecondary, { color: secondaryColor }]}>
                                    {formatEventTime(event.startsAt)}
                                    {event.endsAt ? ` – ${formatEventTime(event.endsAt)}` : ''}
                                </ThemedText>
                            </View>
                        </View>

                        {(event.location || event.mapUrl) ? (
                            <>
                                <View style={[styles.infoDivider, { backgroundColor: borderColor }]} />
                                <View style={styles.infoRow}>
                                    <View style={[styles.infoIconBox, { backgroundColor: badgeBg }]}>
                                        <IconSymbol name="location.fill" size={18} color={textColor} />
                                    </View>
                                    <View style={styles.infoTextWrap}>
                                        <ThemedText style={[styles.infoPrimary, { color: textColor }]}>
                                            {event.location || 'Event location'}
                                        </ThemedText>
                                        {event.mapUrl ? (
                                            <TouchableOpacity
                                                accessibilityRole="link"
                                                accessibilityLabel="Open event location in Maps"
                                                hitSlop={6}
                                                onPress={() => void Linking.openURL(event.mapUrl!)}
                                                style={styles.mapInlineLink}
                                            >
                                                <ThemedText style={[styles.mapInlineText, { color: textColor }]}>
                                                    Open in Maps
                                                </ThemedText>
                                                <IconSymbol name="chevron.right" size={13} color={textColor} />
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                </View>
                            </>
                        ) : null}
                    </View>

                    {/* About */}
                    {event.description ? (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>About this event</ThemedText>
                            <ThemedText style={[styles.description, { color: secondaryColor }]}>
                                {event.description}
                            </ThemedText>
                        </View>
                    ) : null}

                    {/* Attendees */}
                    <View style={[styles.attendeesCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.attendeesHeader}>
                            <ThemedText style={styles.sectionTitleCompact}>Attendees</ThemedText>
                            <ThemedText style={[styles.attendeesFraction, { color: secondaryColor }]}>
                                <ThemedText style={[styles.attendeesFractionBold, { color: textColor }]}>
                                    {event.attendeeCount}
                                </ThemedText>
                                {' '}/ {event.maxCapacity}
                            </ThemedText>
                        </View>

                        <View style={[styles.progressTrack, { backgroundColor: badgeBg }]}>
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        width: `${Math.max(fillRatio > 0 ? 6 : 0, Math.round(fillRatio * 100))}%`,
                                        backgroundColor: isFull ? '#D92D20' : isAlmostFull ? '#F79009' : primaryColor,
                                    },
                                ]}
                            />
                        </View>

                        {event.attendees.length > 0 ? (
                            <>
                                <View style={styles.attendeesRow}>
                                    {event.attendees.slice(0, 6).map((attendee, index) => (
                                        attendee.avatar ? (
                                            <Image
                                                key={attendee.id}
                                                source={{ uri: attendee.avatar }}
                                                style={[
                                                    styles.attendeeAvatar,
                                                    { marginLeft: index > 0 ? -10 : 0, borderColor: cardBg },
                                                ]}
                                            />
                                        ) : (
                                            <View
                                                key={attendee.id}
                                                style={[
                                                    styles.attendeeAvatarFallback,
                                                    {
                                                        marginLeft: index > 0 ? -10 : 0,
                                                        borderColor: cardBg,
                                                        backgroundColor: badgeBg,
                                                    },
                                                ]}
                                            >
                                                <ThemedText style={[styles.attendeeInitials, { color: textColor }]}>
                                                    {getInitials(attendee.name)}
                                                </ThemedText>
                                            </View>
                                        )
                                    ))}
                                    {event.attendeeCount > 6 && (
                                        <View
                                            style={[
                                                styles.moreAttendees,
                                                { backgroundColor: badgeBg, borderColor: cardBg },
                                            ]}
                                        >
                                            <ThemedText style={[styles.moreText, { color: textColor }]}>
                                                +{event.attendeeCount - 6}
                                            </ThemedText>
                                        </View>
                                    )}
                                </View>

                                <TouchableOpacity
                                    accessibilityRole="button"
                                    style={[styles.toggleAttendeesBtn, { borderColor }]}
                                    onPress={() => setShowAttendees((value) => !value)}
                                >
                                    <ThemedText style={[styles.toggleAttendeesText, { color: textColor }]}>
                                        {showAttendees ? 'Hide attendees' : `View all attendees (${event.attendees.length})`}
                                    </ThemedText>
                                    <IconSymbol
                                        name={showAttendees ? 'chevron.up' : 'chevron.down'}
                                        size={15}
                                        color={secondaryColor}
                                    />
                                </TouchableOpacity>

                                {showAttendees && (
                                    <View style={[styles.attendeeList, { borderTopColor: borderColor }]}>
                                        {event.attendees.map((attendee) => (
                                            <View key={attendee.id} style={styles.attendeeListRow}>
                                                {attendee.avatar ? (
                                                    <Image
                                                        source={{ uri: attendee.avatar }}
                                                        style={styles.attendeeListAvatar}
                                                    />
                                                ) : (
                                                    <View
                                                        style={[
                                                            styles.attendeeListAvatarFallback,
                                                            { backgroundColor: badgeBg },
                                                        ]}
                                                    >
                                                        <ThemedText style={[styles.attendeeInitials, { color: textColor }]}>
                                                            {getInitials(attendee.name)}
                                                        </ThemedText>
                                                    </View>
                                                )}
                                                <ThemedText style={[styles.attendeeListName, { color: textColor }]}>
                                                    {attendee.name}
                                                </ThemedText>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </>
                        ) : (
                            <ThemedText style={[styles.noAttendeesText, { color: secondaryColor }]}>
                                Be the first to RSVP for this event.
                            </ThemedText>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Sticky Bottom Bar */}
            <View
                style={[
                    styles.bottomBar,
                    {
                        paddingBottom: Math.max(insets.bottom, 12),
                        borderTopColor: borderColor,
                        backgroundColor: cardBg,
                    },
                ]}
            >
                <View style={styles.bottomSummary}>
                    <ThemedText style={[styles.bottomSummaryTitle, { color: textColor }]}>
                        {footerLabel}
                    </ThemedText>
                    <ThemedText style={[styles.bottomSummarySub, { color: secondaryColor }]}>
                        {event.attendeeCount} / {event.maxCapacity} attending
                    </ThemedText>
                </View>
                <TouchableOpacity
                    accessibilityRole="button"
                    activeOpacity={0.85}
                    style={[
                        styles.rsvpButton,
                        event.isAttending
                            ? { backgroundColor: badgeBg, borderColor, borderWidth: 1 }
                            : { backgroundColor: primaryColor },
                        (isToggling || ended || (isFull && !event.isAttending)) && { opacity: 0.55 },
                    ]}
                    onPress={onPressRsvp}
                    disabled={isToggling || ended || (isFull && !event.isAttending)}
                >
                    {isToggling ? (
                        <ActivityIndicator
                            size="small"
                            color={event.isAttending ? textColor : backgroundColor}
                        />
                    ) : (
                        <>
                            <IconSymbol
                                name={event.isAttending ? 'checkmark.circle.fill' : 'plus.circle.fill'}
                                size={18}
                                color={event.isAttending ? textColor : backgroundColor}
                            />
                            <ThemedText
                                style={[
                                    styles.rsvpText,
                                    { color: event.isAttending ? textColor : backgroundColor },
                                ]}
                            >
                                {ended
                                    ? 'Ended'
                                    : event.isAttending
                                        ? 'Cancel RSVP'
                                        : isFull
                                            ? 'Full'
                                            : !user
                                                ? 'Sign in'
                                                : 'RSVP Now'}
                            </ThemedText>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingLabel: {
        marginTop: 12,
        fontSize: 14,
    },
    stateWrap: {
        flex: 1,
        paddingHorizontal: 28,
        gap: 10,
    },
    stateIconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    stateTitle: {
        fontSize: 18,
        fontWeight: '800',
    },
    stateSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 20,
    },
    stateButtons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 8,
    },
    statePrimaryBtn: {
        paddingHorizontal: 20,
        minHeight: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statePrimaryText: {
        fontSize: 14,
        fontWeight: '700',
    },
    stateSecondaryBtn: {
        paddingHorizontal: 20,
        minHeight: 44,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stateSecondaryText: {
        fontSize: 14,
        fontWeight: '700',
    },
    heroFallback: {
        width: '100%',
        height: 190,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    heroFallbackIcon: {
        width: 72,
        height: 72,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroFallbackDate: {
        fontSize: 13.5,
        fontWeight: '600',
    },
    content: {
        padding: 18,
        gap: 16,
    },
    badgesRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
        borderWidth: 1,
    },
    statusBadgeText: {
        fontSize: 12,
        fontWeight: '700',
    },
    title: {
        fontSize: 26,
        fontWeight: '900',
        letterSpacing: -0.5,
        lineHeight: 32,
    },
    hostCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        minHeight: 60,
    },
    gymAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
    },
    gymAvatarFallback: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gymAvatarInitial: {
        fontSize: 15,
        fontWeight: '800',
    },
    hostLabel: {
        fontSize: 11.5,
        fontWeight: '600',
    },
    gymNameBold: {
        fontSize: 15,
        fontWeight: '700',
    },
    quickActionsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    quickActionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minHeight: 44,
        paddingHorizontal: 10,
        borderRadius: 12,
        borderWidth: 1,
    },
    quickActionText: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    infoCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 14,
        gap: 14,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    infoIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoTextWrap: {
        flex: 1,
        gap: 2,
        justifyContent: 'center',
        minHeight: 40,
    },
    infoPrimary: {
        fontSize: 15,
        fontWeight: '700',
    },
    infoSecondary: {
        fontSize: 13.5,
        fontWeight: '500',
    },
    infoDivider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 52,
    },
    mapInlineLink: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 2,
        marginTop: 4,
    },
    mapInlineText: {
        fontSize: 13,
        fontWeight: '700',
        textDecorationLine: 'underline',
    },
    section: {
        gap: 8,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    sectionTitleCompact: {
        fontSize: 16,
        fontWeight: '800',
    },
    description: {
        fontSize: 15,
        lineHeight: 23,
    },
    attendeesCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 15,
        gap: 12,
    },
    attendeesHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    attendeesFraction: {
        fontSize: 13.5,
        fontWeight: '500',
    },
    attendeesFractionBold: {
        fontSize: 14.5,
        fontWeight: '800',
    },
    progressTrack: {
        height: 6,
        borderRadius: 999,
        overflow: 'hidden',
        width: '100%',
    },
    progressFill: {
        height: '100%',
        borderRadius: 999,
    },
    attendeesRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    attendeeAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 2,
    },
    attendeeAvatarFallback: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    attendeeInitials: {
        fontSize: 12,
        fontWeight: '800',
    },
    moreAttendees: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: -10,
    },
    moreText: {
        fontSize: 11.5,
        fontWeight: '800',
    },
    toggleAttendeesBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 44,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1,
    },
    toggleAttendeesText: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    attendeeList: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: 10,
        gap: 10,
    },
    attendeeListRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    attendeeListAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    attendeeListAvatarFallback: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    attendeeListName: {
        fontSize: 14,
        fontWeight: '600',
    },
    noAttendeesText: {
        fontSize: 13.5,
    },
    bottomBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        paddingHorizontal: 18,
        paddingTop: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    bottomSummary: {
        flex: 1,
        gap: 1,
    },
    bottomSummaryTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    bottomSummarySub: {
        fontSize: 12.5,
        fontWeight: '500',
    },
    rsvpButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 22,
        minHeight: 48,
        minWidth: 144,
        borderRadius: 14,
        gap: 7,
    },
    rsvpText: {
        fontSize: 15,
        fontWeight: '800',
    },
});
