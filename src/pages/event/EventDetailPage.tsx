import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { EventService } from '@/services/event.service';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface EventDetail {
    id: string;
    title: string;
    description: string;
    imageUrl: string | null;
    startsAt: string;
    endsAt: string | null;
    location: string | null;
    maxCapacity: number;
    gymName: string;
    attendeeCount: number;
    attendees: { id: string; avatar: string; name: string }[];
    isAttending: boolean;
}

const formatEventDate = (iso: string) => {
    return new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
};

const formatEventTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

export function EventDetailPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { user } = useAuth();

    const [event, setEvent] = useState<EventDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [isToggling, setIsToggling] = useState(false);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');

    useEffect(() => {
        if (!id) return;

        const load = async () => {
            setLoading(true);
            const { data, error } = await EventService.getEvent(id as string, user?.id);
            if (!error && data) {
                setEvent(data);
            } else {
                setEvent(null);
            }
            setLoading(false);
        };

        load();
    }, [id, user?.id]);

    const handleRSVP = async () => {
        if (!event || !user) return;
        setIsToggling(true);
        const { error } = await EventService.toggleRSVP(event.id, user.id);
        setIsToggling(false);
        if (error) {
            Alert.alert('Error', 'Failed to update RSVP');
            return;
        }
        const { data } = await EventService.getEvent(event.id, user.id);
        if (data) setEvent(data);
    };

    const handleAddToCalendar = () => {
        Alert.alert('Coming soon', 'Calendar integration is not available yet.');
    };

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={accentColor} />
            </ThemedView>
        );
    }

    if (!event) {
        return (
            <ThemedView style={[styles.container, styles.center]}>
                <ThemedText>Event not found</ThemedText>
            </ThemedView>
        );
    }

    const isFull = event.attendeeCount >= event.maxCapacity;

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Event"
                leftAction={{ icon: 'chevron.left', onPress: () => router.back() }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Hero Image */}
                {event.imageUrl ? (
                    <Image source={{ uri: event.imageUrl }} style={styles.heroImage} />
                ) : (
                    <View style={[styles.heroImage, styles.heroFallback, { backgroundColor: borderColor }]}>
                        <IconSymbol name="calendar" size={48} color={secondaryColor} />
                    </View>
                )}

                <View style={styles.content}>
                    {/* Title & Gym */}
                    <ThemedText style={styles.title}>{event.title}</ThemedText>
                    {event.gymName ? (
                        <ThemedText style={[styles.gymName, { color: secondaryColor }]}>
                            at {event.gymName}
                        </ThemedText>
                    ) : null}

                    {/* Date & Time Card */}
                    <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.infoRow}>
                            <IconSymbol name="calendar" size={20} color={accentColor} />
                            <ThemedText style={styles.infoText}>{formatEventDate(event.startsAt)}</ThemedText>
                        </View>
                        <View style={styles.infoRow}>
                            <IconSymbol name="timer" size={20} color={accentColor} />
                            <ThemedText style={styles.infoText}>
                                {formatEventTime(event.startsAt)}
                                {event.endsAt ? ` - ${formatEventTime(event.endsAt)}` : ''}
                            </ThemedText>
                        </View>
                        {event.location ? (
                            <View style={styles.infoRow}>
                                <IconSymbol name="location.fill" size={20} color={accentColor} />
                                <ThemedText style={styles.infoText}>{event.location}</ThemedText>
                            </View>
                        ) : null}
                    </View>

                    {/* Description */}
                    {event.description ? (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>About</ThemedText>
                            <ThemedText style={[styles.description, { color: secondaryColor }]}>
                                {event.description}
                            </ThemedText>
                        </View>
                    ) : null}

                    {/* Attendees */}
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>
                            Attending ({event.attendeeCount}/{event.maxCapacity})
                        </ThemedText>
                        <View style={styles.attendeesRow}>
                            {event.attendees.slice(0, 5).map((attendee, index) => (
                                attendee.avatar ? (
                                    <Image
                                        key={attendee.id}
                                        source={{ uri: attendee.avatar }}
                                        style={[
                                            styles.attendeeAvatar,
                                            { marginLeft: index > 0 ? -12 : 0 }
                                        ]}
                                    />
                                ) : null
                            ))}
                            {event.attendeeCount > 5 && (
                                <View style={[styles.moreAttendees, { backgroundColor: borderColor }]}>
                                    <ThemedText style={styles.moreText}>
                                        +{event.attendeeCount - 5}
                                    </ThemedText>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Actions */}
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[
                                styles.rsvpButton,
                                { backgroundColor: event.isAttending ? borderColor : primaryColor }
                            ]}
                            onPress={handleRSVP}
                            disabled={isToggling}
                        >
                            <IconSymbol
                                name={event.isAttending ? 'checkmark.circle.fill' : 'plus.circle.fill'}
                                size={20}
                                color={event.isAttending ? textColor : '#fff'}
                            />
                            <ThemedText style={[
                                styles.rsvpText,
                                { color: event.isAttending ? textColor : '#fff' }
                            ]}>
                                {event.isAttending ? 'Attending' : isFull ? 'Full' : 'RSVP'}
                            </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.calendarButton, { borderColor }]}
                            onPress={handleAddToCalendar}
                        >
                            <IconSymbol name="calendar" size={20} color={textColor} />
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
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
    heroImage: {
        width: '100%',
        height: 220,
    },
    heroFallback: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    gymName: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 20,
    },
    infoCard: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        gap: 12,
        marginBottom: 24,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    infoText: {
        fontSize: 14,
        fontWeight: '600',
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    description: {
        fontSize: 14,
        lineHeight: 22,
    },
    attendeesRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    attendeeAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 2,
        borderColor: '#fff',
    },
    moreAttendees: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: -12,
    },
    moreText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    rsvpButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
    },
    rsvpText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    calendarButton: {
        width: 50,
        height: 50,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});