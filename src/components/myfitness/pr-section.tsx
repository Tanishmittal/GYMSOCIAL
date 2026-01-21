import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface PrSectionProps {
    userId?: string;
}

export function PrSection({ userId }: PrSectionProps) {
    const [records, setRecords] = useState<{ id: string; exercise: string; value: string; date: string; change?: string }[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        const loadPRs = async () => {
            setLoading(true);
            const { data } = await ProfileService.getUserPRs(userId);
            if (data) setRecords(data as any);
            setLoading(false);
        };

        loadPRs();
    }, [userId]);
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const successColor = '#12B76A';

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Personal Records</ThemedText>
            <View style={[styles.list, { backgroundColor: cardColor, borderColor }]}>
                {loading ? (
                    <ActivityIndicator style={{ padding: 20 }} color="#7F56D9" />
                ) : records.length === 0 ? (
                    <ThemedText style={{ padding: 20, textAlign: 'center', opacity: 0.6 }}>No records found</ThemedText>
                ) : (
                    records.map((pr, index) => (
                        <View
                            key={pr.id}
                            style={[
                                styles.item,
                                index !== records.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }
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
                                    <ThemedText style={[styles.changeText, { color: successColor }]}>{pr.change || 'New PR'}</ThemedText>
                                </View>
                            </View>
                        </View>
                    ))
                )}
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
