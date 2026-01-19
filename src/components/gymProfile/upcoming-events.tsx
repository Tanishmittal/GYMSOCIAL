import React from 'react';
import { StyleSheet, View, TouchableOpacity, Image } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface Event {
    id: string;
    title: string;
    date: string;
    imageUrl: string;
}

interface UpcomingEventsProps {
    events: Event[];
}

export function UpcomingEvents({ events }: UpcomingEventsProps) {
    const primaryColor = useThemeColor({}, 'primary');

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <ThemedText style={styles.title}>Upcoming Events</ThemedText>
                <TouchableOpacity>
                    <ThemedText style={[styles.seeAll, { color: primaryColor }]}>See All</ThemedText>
                </TouchableOpacity>
            </View>

            <View style={styles.list}>
                {events.map((event) => (
                    <TouchableOpacity key={event.id} style={styles.card}>
                        <Image source={{ uri: event.imageUrl }} style={styles.image} />
                        <View style={styles.overlay}>
                            <ThemedText style={styles.eventDate}>{event.date}</ThemedText>
                            <ThemedText style={styles.eventTitle}>{event.title}</ThemedText>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    seeAll: {
        fontSize: 14,
        fontWeight: '600',
    },
    list: {
        gap: 12,
    },
    card: {
        height: 120,
        borderRadius: 16,
        overflow: 'hidden',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.3)',
        padding: 16,
        justifyContent: 'flex-end',
    },
    eventDate: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: 'bold',
    },
    eventTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 4,
    },
});
