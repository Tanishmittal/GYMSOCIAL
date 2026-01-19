import React from 'react';
import { StyleSheet, View, ScrollView, Pressable } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface RecordItem {
    id: string;
    exercise: string;
    value: string;
    unit: string;
    date: string;
}

const RECORDS: RecordItem[] = [
    { id: '1', exercise: 'BENCH PRESS', value: '225', unit: 'lbs', date: 'OCT 2023' },
    { id: '2', exercise: 'DEADLIFT', value: '405', unit: 'lbs', date: 'NOV 2023' },
    { id: '3', exercise: '5K RUN', value: '21:40', unit: '', date: 'SEP 2023' },
];

export function PersonalRecords() {
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <ThemedText style={[styles.sectionTitle, { color: textColor }]}>PERSONAL RECORDS</ThemedText>
                <Pressable>
                    <ThemedText style={[styles.historyLink, { color: secondaryColor }]}>HISTORY</ThemedText>
                </Pressable>
            </View>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {RECORDS.map((record) => (
                    <View key={record.id} style={[styles.recordCard, { backgroundColor: cardBg, borderColor: border }]}>
                        <ThemedText style={[styles.exerciseLabel, { color: secondaryColor }]}>{record.exercise}</ThemedText>
                        <View style={styles.valueRow}>
                            <ThemedText style={styles.recordValue}>{record.value}</ThemedText>
                            {record.unit ? <ThemedText style={[styles.recordUnit, { color: secondaryColor }]}>{record.unit}</ThemedText> : null}
                        </View>
                        <ThemedText style={styles.recordDate}>{record.date}</ThemedText>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 30,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    historyLink: {
        fontSize: 11,
        fontWeight: '700',
    },
    scrollContent: {
        paddingHorizontal: 15,
    },
    recordCard: {
        width: 150,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        marginHorizontal: 5,
        justifyContent: 'center',
    },
    exerciseLabel: {
        fontSize: 10,
        fontWeight: '700',
        marginBottom: 12,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 12,
    },
    recordValue: {
        fontSize: 24,
        fontWeight: '800',
    },
    recordUnit: {
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
    },
    recordDate: {
        fontSize: 10,
        fontWeight: '600',
        color: '#C7C7CC', // Stay light grey for subtlety
    },
});
