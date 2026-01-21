import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SESSION_TYPES, TIME_SLOTS } from '@/constants/config';

// Dynamic Date Generator
const generateUpcomingDays = () => {
    const days = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        days.push({
            day: dayNames[date.getDay()],
            date: date.getDate().toString(),
            month: months[date.getMonth()],
            full: date.toISOString().split('T')[0]
        });
    }
    return days;
};

const UPCOMING_DAYS = generateUpcomingDays();

export default function BookGymScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const [selectedDate, setSelectedDate] = useState(UPCOMING_DAYS[0].full);
    const [selectedType, setSelectedType] = useState('access');
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // Theme Colors
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = '#667085';

    const handleConfirm = async () => {
        if (!selectedTime) return;
        setIsSubmitting(true);
        try {
            // In a real app, we'd fetch the class/session ID dynamically.
            // Using a placeholder for now since we don't have list of gym sessions.
            const { error } = await GymService.bookClass('session-placeholder');
            if (error) throw error;
            setIsSuccess(true);
        } catch (err) {
            console.error('Booking failed:', err);
            // Handle error (e.g., toast or alert)
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <ThemedView style={styles.successContainer}>
                <View style={styles.successContent}>
                    <View style={[styles.successIconCircle, { backgroundColor: '#E7F9F0' }]}>
                        <Ionicons name="checkmark-circle" size={80} color="#12B76A" />
                    </View>
                    <ThemedText type="title" style={styles.successTitle}>Booking Confirmed!</ThemedText>
                    <ThemedText style={styles.successSubtext}>
                        You&apos;re all set for your session at Iron Peak Fitness.
                    </ThemedText>

                    <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
                        <View style={styles.summaryRow}>
                            <ThemedText style={styles.summaryLabel}>Date</ThemedText>
                            <ThemedText style={styles.summaryValue}>
                                {UPCOMING_DAYS.find(d => d.full === selectedDate)?.day}, {UPCOMING_DAYS.find(d => d.full === selectedDate)?.month} {UPCOMING_DAYS.find(d => d.full === selectedDate)?.date}
                            </ThemedText>
                        </View>
                        <View style={styles.summaryRow}>
                            <ThemedText style={styles.summaryLabel}>Time</ThemedText>
                            <ThemedText style={styles.summaryValue}>{selectedTime}</ThemedText>
                        </View>
                        <View style={styles.summaryRow}>
                            <ThemedText style={styles.summaryLabel}>Type</ThemedText>
                            <ThemedText style={styles.summaryValue}>
                                {SESSION_TYPES.find(t => t.id === selectedType)?.title}
                            </ThemedText>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.doneButton, { backgroundColor: '#101828' }]}
                        onPress={() => router.back()}
                    >
                        <ThemedText style={styles.doneButtonText}>Back to Profile</ThemedText>
                    </TouchableOpacity>
                </View>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={[styles.header, { borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={textColor} />
                </TouchableOpacity>
                <ThemedText type="subtitle">Book a Session</ThemedText>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Gym Info Mini Card */}
                <View style={[styles.gymMiniCard, { backgroundColor: cardColor, borderColor }]}>
                    <Image
                        source={{ uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200' }}
                        style={styles.gymLogo}
                    />
                    <View style={styles.gymTextInfo}>
                        <ThemedText style={styles.gymName}>Iron Peak Fitness</ThemedText>
                        <ThemedText style={styles.gymLoc}>Downtown Los Angeles, CA</ThemedText>
                    </View>
                </View>

                {/* Date Selection */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionHeader}>Select Date</ThemedText>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
                        {UPCOMING_DAYS.map((item) => {
                            const isSelected = selectedDate === item.full;
                            return (
                                <TouchableOpacity
                                    key={item.full}
                                    onPress={() => setSelectedDate(item.full)}
                                    style={[
                                        styles.dateChip,
                                        {
                                            borderColor: isSelected ? primaryColor : borderColor,
                                            backgroundColor: isSelected ? primaryColor : cardColor
                                        }
                                    ]}
                                >
                                    <ThemedText style={[styles.dateDay, { color: isSelected ? '#FFF' : secondaryText }]}>{item.day}</ThemedText>
                                    <ThemedText style={[styles.dateNumber, { color: isSelected ? '#FFF' : textColor }]}>{item.date}</ThemedText>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>

                {/* Session Type */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionHeader}>Session Type</ThemedText>
                    <View style={styles.typeRow}>
                        {SESSION_TYPES.map((type) => {
                            const isSelected = selectedType === type.id;
                            return (
                                <TouchableOpacity
                                    key={type.id}
                                    onPress={() => setSelectedType(type.id)}
                                    style={[
                                        styles.typeCard,
                                        {
                                            borderColor: isSelected ? primaryColor : borderColor,
                                            backgroundColor: isSelected ? (primaryColor + '10') : cardColor
                                        }
                                    ]}
                                >
                                    <View style={[styles.typeIcon, { backgroundColor: isSelected ? primaryColor : backgroundColor }]}>
                                        <Ionicons name={type.icon as any} size={20} color={isSelected ? '#FFF' : secondaryText} />
                                    </View>
                                    <ThemedText style={[styles.typeTitle, { color: textColor }]}>{type.title}</ThemedText>
                                    <ThemedText style={styles.typePrice}>{type.price}</ThemedText>
                                    {isSelected && <View style={[styles.typeRadio, { backgroundColor: primaryColor }]} />}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* Time Slots */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionHeader}>Available Times</ThemedText>
                    <View style={styles.timeGrid}>
                        {TIME_SLOTS.map((time) => {
                            const isSelected = selectedTime === time;
                            return (
                                <TouchableOpacity
                                    key={time}
                                    onPress={() => setSelectedTime(time)}
                                    style={[
                                        styles.timeSlot,
                                        {
                                            borderColor: isSelected ? primaryColor : borderColor,
                                            backgroundColor: isSelected ? primaryColor : cardColor
                                        }
                                    ]}
                                >
                                    <ThemedText style={[styles.timeText, { color: isSelected ? '#FFF' : textColor }]}>
                                        {time}
                                    </ThemedText>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Footer */}
            <View style={[styles.footer, { borderTopColor: borderColor, backgroundColor: cardColor }]}>
                <View>
                    <ThemedText style={styles.totalLabel}>Total Amount</ThemedText>
                    <ThemedText style={styles.totalValue}>
                        {SESSION_TYPES.find(t => t.id === selectedType)?.price}
                    </ThemedText>
                </View>
                <TouchableOpacity
                    onPress={handleConfirm}
                    disabled={!selectedTime || isSubmitting}
                    style={[
                        styles.confirmButton,
                        { backgroundColor: (!selectedTime || isSubmitting) ? '#98A2B3' : '#101828' }
                    ]}
                >
                    <ThemedText style={styles.confirmText}>
                        {isSubmitting ? 'Processing...' : 'Confirm Booking'}
                    </ThemedText>
                </TouchableOpacity>
            </View>
        </ThemedView>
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
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    closeButton: {
        padding: 8,
    },
    content: {
        flex: 1,
    },
    gymMiniCard: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 20,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
    },
    gymLogo: {
        width: 48,
        height: 48,
        borderRadius: 8,
    },
    gymTextInfo: {
        marginLeft: 12,
    },
    gymName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    gymLoc: {
        fontSize: 12,
        color: '#667085',
        marginTop: 2,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: 'bold',
        paddingHorizontal: 20,
        marginBottom: 12,
    },
    dateScroll: {
        paddingLeft: 20,
    },
    dateChip: {
        width: 60,
        height: 70,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
    },
    dateDay: {
        fontSize: 12,
        fontWeight: '500',
    },
    dateNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 4,
    },
    typeRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
    },
    typeCard: {
        flex: 1,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        position: 'relative',
    },
    typeIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    typeTitle: {
        fontSize: 14,
        fontWeight: '600',
    },
    typePrice: {
        fontSize: 12,
        color: '#667085',
        marginTop: 4,
    },
    typeRadio: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    timeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 20,
        gap: 10,
    },
    timeSlot: {
        width: '31%',
        paddingVertical: 12,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
    },
    timeText: {
        fontSize: 13,
        fontWeight: '500',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        paddingBottom: 40,
        borderTopWidth: 1,
    },
    totalLabel: {
        fontSize: 12,
        color: '#667085',
    },
    totalValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    confirmButton: {
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 14,
    },
    confirmText: {
        color: '#FFF',
        fontWeight: 'bold',
    },

    // Success Styles
    successContainer: {
        flex: 1,
        paddingTop: 80,
    },
    successContent: {
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    successIconCircle: {
        width: 140,
        height: 140,
        borderRadius: 70,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 32,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    successSubtext: {
        textAlign: 'center',
        color: '#667085',
        lineHeight: 22,
        marginBottom: 40,
    },
    summaryCard: {
        width: '100%',
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 40,
        gap: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 14,
        color: '#667085',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    doneButton: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
    },
    doneButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
    }
});
