import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

const PRS = [
    { id: '1', exercise: 'Bench Press', value: '115 kg', change: '+5 kg', date: 'Jan 12' },
    { id: '2', exercise: 'Deadlift', value: '180 kg', change: '+10 kg', date: 'Jan 15' },
    { id: '3', exercise: 'Back Squat', value: '145 kg', change: 'New PR', date: 'Yesterday' },
    { id: '4', exercise: 'Military Press', value: '75 kg', change: '+2.5 kg', date: 'Jan 08' },
];

export function PrSection() {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const successColor = '#12B76A';

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Personal Records</ThemedText>
            <View style={[styles.list, { backgroundColor: cardColor, borderColor }]}>
                {PRS.map((pr, index) => (
                    <View
                        key={pr.id}
                        style={[
                            styles.item,
                            index !== PRS.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }
                        ]}
                    >
                        <View style={styles.left}>
                            <ThemedText style={styles.exerciseName}>{pr.exercise}</ThemedText>
                            <ThemedText style={styles.date}>{pr.date}</ThemedText>
                        </View>
                        <View style={styles.right}>
                            <ThemedText style={styles.value}>{pr.value}</ThemedText>
                            <View style={styles.changeRow}>
                                <Ionicons name="trending-up" size={12} color={successColor} />
                                <ThemedText style={[styles.changeText, { color: successColor }]}>{pr.change}</ThemedText>
                            </View>
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        marginTop: 32,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    list: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
    },
    item: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    left: {
        gap: 2,
    },
    exerciseName: {
        fontSize: 15,
        fontWeight: 'bold',
    },
    date: {
        fontSize: 12,
        color: '#667085',
    },
    right: {
        alignItems: 'flex-end',
        gap: 2,
    },
    value: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    changeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    changeText: {
        fontSize: 11,
        fontWeight: '600',
    },
});
