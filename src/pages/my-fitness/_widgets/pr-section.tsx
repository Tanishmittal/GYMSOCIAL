import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { UserPR } from '@/types';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

interface PrSectionProps {
    userId?: string;
}

export function PrSection({ userId }: PrSectionProps) {
    const router = useRouter();
    const [records, setRecords] = useState<UserPR[]>([]);
    const [loading, setLoading] = useState(true);

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const successColor = '#12B76A';

    useEffect(() => {
        if (!userId) {
            setLoading(false);
            return;
        }

        const loadPRs = async () => {
            setLoading(true);
            try {
                const { data } = await ProfileService.getUserPRs(userId);
                if (data) setRecords(data);
            } finally {
                setLoading(false);
            }
        };

        loadPRs();
    }, [userId]);

    return (
        <View style={styles.container}>
            <View style={[styles.list, { backgroundColor: cardColor, borderColor }]}>
                {loading ? (
                    <ActivityIndicator style={{ padding: 24 }} color={primaryColor} />
                ) : records.length === 0 ? (
                    <View style={styles.emptyContainer}>
                        <IconSymbol name="medal.fill" size={28} color={secondaryColor} />
                        <ThemedText style={[styles.emptyText, { color: secondaryColor }]}>
                            No personal records logged yet.
                        </ThemedText>
                    </View>
                ) : (
                    records.map((pr, index) => (
                        <TouchableOpacity
                            key={pr.id || index}
                            style={[
                                styles.item,
                                index !== records.length - 1 && { borderBottomWidth: 1, borderBottomColor: borderColor }
                            ]}
                            onPress={() => router.push({ pathname: '/record/[id]', params: { id: pr.id || '1', name: pr.exercise } })}
                        >
                            <View style={styles.left}>
                                <ThemedText style={styles.exerciseName}>{pr.exercise}</ThemedText>
                                <ThemedText style={[styles.date, { color: secondaryColor }]}>{pr.date}</ThemedText>
                            </View>
                            <View style={styles.right}>
                                <View style={styles.valueRow}>
                                    <ThemedText style={styles.value}>{pr.value}</ThemedText>
                                    <ThemedText style={[styles.unit, { color: secondaryColor }]}>{pr.unit || 'kg'}</ThemedText>
                                </View>
                                <View style={styles.changeRow}>
                                    <IconSymbol name="chart.line.uptrend.xyaxis" size={12} color={successColor} />
                                    <ThemedText style={[styles.changeText, { color: successColor }]}>{(pr as any).change || 'PR'}</ThemedText>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 8,
    },
    list: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
    },
    emptyContainer: {
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    emptyText: {
        fontSize: 13,
        fontWeight: '600',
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
    },
    right: {
        alignItems: 'flex-end',
        gap: 2,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 3,
    },
    value: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    unit: {
        fontSize: 12,
        fontWeight: '600',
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
