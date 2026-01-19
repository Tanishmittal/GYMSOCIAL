import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

interface ActivityItemProps {
    title: string;
    date: string;
    duration: string;
    volume?: string;
    onPress?: () => void;
}

export function ActivityItem({ title, date, duration, volume, onPress }: ActivityItemProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <TouchableOpacity
            style={[styles.container, { backgroundColor: cardColor, borderColor }]}
            onPress={onPress}
        >
            <View style={styles.left}>
                <View style={styles.dateContainer}>
                    <ThemedText style={[styles.dateText, { color: secondaryText }]}>{date.split(' ')[0]}</ThemedText>
                    <ThemedText style={styles.dayText}>{date.split(' ')[1]}</ThemedText>
                </View>
                <View style={styles.divider} />
                <View style={styles.content}>
                    <ThemedText style={styles.title}>{title}</ThemedText>
                    <View style={styles.metaRow}>
                        <Ionicons name="time-outline" size={14} color={secondaryText} />
                        <ThemedText style={[styles.metaText, { color: secondaryText }]}>{duration}</ThemedText>
                        {volume && (
                            <>
                                <View style={styles.dot} />
                                <Ionicons name="barbell-outline" size={14} color={secondaryText} />
                                <ThemedText style={[styles.metaText, { color: secondaryText }]}>{volume}</ThemedText>
                            </>
                        )}
                    </View>
                </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={secondaryText} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 12,
        marginHorizontal: 20,
    },
    left: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    dateContainer: {
        alignItems: 'center',
        width: 40,
    },
    dateText: {
        fontSize: 10,
        textTransform: 'uppercase',
        fontWeight: 'bold',
    },
    dayText: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    divider: {
        width: 1,
        height: 30,
        backgroundColor: '#EAECF0',
        marginHorizontal: 16,
    },
    content: {
        flex: 1,
    },
    title: {
        fontSize: 15,
        fontWeight: '600',
        marginBottom: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    metaText: {
        fontSize: 12,
        marginLeft: 4,
    },
    dot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: '#D0D5DD',
        marginHorizontal: 8,
    },
});
