import React from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface ClassItem {
    id: string;
    time: string;
    ampm: string;
    title: string;
    instructor: string;
    duration: string;
    isFull?: boolean;
}

interface ClassCardProps {
    classItem: ClassItem;
}

export function ClassCard({ classItem }: ClassCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');

    return (
        <View style={[styles.container, { backgroundColor: cardBg }]}>
            <View style={styles.timeContainer}>
                <ThemedText style={styles.time}>{classItem.time}</ThemedText>
                <ThemedText style={styles.ampm}>{classItem.ampm}</ThemedText>
            </View>

            <View style={styles.details}>
                <ThemedText style={styles.title}>{classItem.title}</ThemedText>
                <ThemedText style={styles.meta}>{classItem.instructor} • {classItem.duration}</ThemedText>
            </View>

            <TouchableOpacity
                disabled={classItem.isFull}
                style={[
                    styles.joinButton,
                    { backgroundColor: classItem.isFull ? '#EAECF0' : primaryColor }
                ]}
            >
                <ThemedText style={[
                    styles.joinText,
                    { color: classItem.isFull ? '#667085' : '#FFFFFF' }
                ]}>
                    {classItem.isFull ? 'FULL' : 'JOIN'}
                </ThemedText>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
    },
    timeContainer: {
        alignItems: 'center',
        paddingRight: 16,
        borderRightWidth: 1,
        borderRightColor: '#EAECF0',
        minWidth: 70,
    },
    time: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    ampm: {
        fontSize: 12,
        fontWeight: '600',
        color: '#667085',
    },
    details: {
        flex: 1,
        paddingLeft: 16,
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    meta: {
        fontSize: 13,
        color: '#667085',
        marginTop: 4,
    },
    joinButton: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 10,
    },
    joinText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
});
