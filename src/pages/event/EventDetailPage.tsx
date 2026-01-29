import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Mock event data (would come from service in production)
const MOCK_EVENT = {
    id: '1',
    title: 'Morning HIIT Session',
    description: 'Join us for an intense 45-minute high-intensity interval training session. All fitness levels welcome! Bring water and a towel.',
    date: 'Saturday, Feb 1, 2025',
    time: '7:00 AM - 7:45 AM',
    location: 'Main Gym Floor',
    gymName: 'FitZone Downtown',
    attendeeCount: 24,
    maxCapacity: 30,
    attendees: [
        { id: '1', avatar: 'https://i.pravatar.cc/100?img=1' },
        { id: '2', avatar: 'https://i.pravatar.cc/100?img=2' },
        { id: '3', avatar: 'https://i.pravatar.cc/100?img=3' },
        { id: '4', avatar: 'https://i.pravatar.cc/100?img=4' },
        { id: '5', avatar: 'https://i.pravatar.cc/100?img=5' },
    ],
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
};

export function EventDetailPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const [isAttending, setIsAttending] = useState(false);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');

    const event = MOCK_EVENT; // In production: fetch by id

    const handleRSVP = () => {
        setIsAttending(!isAttending);
        // TODO: Call EventService.toggleRSVP(eventId, userId)
    };

    const handleAddToCalendar = () => {
        // TODO: Use expo-calendar or Linking to add event
        console.log('Add to calendar');
    };

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Event"
                leftAction={{ icon: 'chevron.left', onPress: () => router.back() }}
            />

            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Hero Image */}
                <Image source={{ uri: event.imageUrl }} style={styles.heroImage} />

                <View style={styles.content}>
                    {/* Title & Gym */}
                    <ThemedText style={styles.title}>{event.title}</ThemedText>
                    <ThemedText style={[styles.gymName, { color: secondaryColor }]}>
                        at {event.gymName}
                    </ThemedText>

                    {/* Date & Time Card */}
                    <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.infoRow}>
                            <IconSymbol name="calendar" size={20} color={accentColor} />
                            <ThemedText style={styles.infoText}>{event.date}</ThemedText>
                        </View>
                        <View style={styles.infoRow}>
                            <IconSymbol name="timer" size={20} color={accentColor} />
                            <ThemedText style={styles.infoText}>{event.time}</ThemedText>
                        </View>
                        <View style={styles.infoRow}>
                            <IconSymbol name="location.fill" size={20} color={accentColor} />
                            <ThemedText style={styles.infoText}>{event.location}</ThemedText>
                        </View>
                    </View>

                    {/* Description */}
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>About</ThemedText>
                        <ThemedText style={[styles.description, { color: secondaryColor }]}>
                            {event.description}
                        </ThemedText>
                    </View>

                    {/* Attendees */}
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>
                            Attending ({event.attendeeCount}/{event.maxCapacity})
                        </ThemedText>
                        <View style={styles.attendeesRow}>
                            {event.attendees.map((attendee, index) => (
                                <Image
                                    key={attendee.id}
                                    source={{ uri: attendee.avatar }}
                                    style={[
                                        styles.attendeeAvatar,
                                        { marginLeft: index > 0 ? -12 : 0 }
                                    ]}
                                />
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
                                { backgroundColor: isAttending ? borderColor : primaryColor }
                            ]}
                            onPress={handleRSVP}
                        >
                            <IconSymbol
                                name={isAttending ? 'checkmark.circle.fill' : 'plus.circle.fill'}
                                size={20}
                                color={isAttending ? textColor : '#fff'}
                            />
                            <ThemedText style={[
                                styles.rsvpText,
                                { color: isAttending ? textColor : '#fff' }
                            ]}>
                                {isAttending ? 'Attending' : 'RSVP'}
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
    heroImage: {
        width: '100%',
        height: 220,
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
