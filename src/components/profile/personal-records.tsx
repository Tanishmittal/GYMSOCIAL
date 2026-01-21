import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface RecordItem {
    id: string;
    exercise: string;
    value: string;
    unit: string;
    date: string;
}

interface PersonalRecordsProps {
    userId?: string;
}

export function PersonalRecords({ userId }: PersonalRecordsProps) {
    const router = useRouter();
    const [records, setRecords] = useState<RecordItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        const loadPRs = async () => {
            setLoading(true);
            const { data } = await ProfileService.getUserPRs(userId);
            if (data) setRecords(data as RecordItem[]);
            setLoading(false);
        };

        loadPRs();
    }, [userId]);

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
                {loading ? (
                    <ActivityIndicator style={{ padding: 20 }} />
                ) : records.length === 0 ? (
                    <ThemedText style={{ paddingHorizontal: 20, opacity: 0.6 }}>No records yet</ThemedText>
                ) : (
                    records.map((record) => (
                        <Pressable
                            key={record.id}
                            style={[styles.recordCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={() => router.push({ pathname: '/record/[id]', params: { id: record.id, name: record.exercise } })}
                        >
                            <ThemedText style={[styles.exerciseLabel, { color: secondaryColor }]}>{record.exercise}</ThemedText>
                            <View style={styles.valueRow}>
                                <ThemedText style={styles.recordValue}>{record.value}</ThemedText>
                                {record.unit ? <ThemedText style={[styles.recordUnit, { color: secondaryColor }]}>{record.unit}</ThemedText> : null}
                            </View>
                            <ThemedText style={styles.recordDate}>{record.date}</ThemedText>
                        </Pressable>
                    ))
                )}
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
