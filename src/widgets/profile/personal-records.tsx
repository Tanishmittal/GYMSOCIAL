import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface RecordItem {
    id: string;
    exercise: string;
    value: string;
    unit: string;
    date: string;
}

interface PersonalRecordsProps {
    userId?: string;
    isOwner?: boolean;
}

export function PersonalRecords({ userId, isOwner = true }: PersonalRecordsProps) {
    const isDark = useColorScheme() === 'dark';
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
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');

    return (
        <View style={styles.cardOuterWrapper}>
            <View style={[styles.islandCard, { backgroundColor: cardBg, borderColor: border }]}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.headerDot, { backgroundColor: accentColor }]} />
                        <ThemedText style={[styles.sectionTitle, { color: textColor }]}>
                            PERSONAL RECORDS
                        </ThemedText>
                    </View>
                    {isOwner && (
                        <TouchableOpacity
                            style={[styles.historyPill, { backgroundColor: badgeBg }]}
                            activeOpacity={0.7}
                            onPress={() => router.push('/my-fitness')}
                        >
                            <ThemedText style={[styles.historyText, { color: secondaryColor }]}>
                                HISTORY
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                </View>

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator color={accentColor} />
                    </View>
                ) : records.length === 0 ? (
                    <View style={[styles.emptyContainer, { backgroundColor: isDark ? '#161618' : '#FAFAFA', borderColor: border }]}>
                        <IconSymbol name="trophy.fill" size={24} color={secondaryColor} />
                        <ThemedText style={[styles.emptyText, { color: secondaryColor }]}>
                            No personal records logged yet
                        </ThemedText>
                    </View>
                ) : (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {records.map((record) => (
                            <Pressable
                                key={record.id}
                                style={[
                                    styles.recordCard,
                                    {
                                        backgroundColor: isDark ? '#161618' : '#F7F7F8',
                                        borderColor: border,
                                    },
                                ]}
                                onPress={() =>
                                    router.push({
                                        pathname: '/record/[id]',
                                        params: { id: record.id, name: record.exercise },
                                    })
                                }
                            >
                                <ThemedText
                                    style={[styles.exerciseLabel, { color: textColor }]}
                                    numberOfLines={1}
                                >
                                    {record.exercise}
                                </ThemedText>
                                <View style={styles.valueRow}>
                                    <ThemedText style={[styles.recordValue, { color: textColor }]}>
                                        {record.value}
                                    </ThemedText>
                                    {record.unit ? (
                                        <ThemedText style={[styles.recordUnit, { color: secondaryColor }]}>
                                            {record.unit}
                                        </ThemedText>
                                    ) : null}
                                </View>
                                <View style={[styles.metricUnderline, { backgroundColor: accentColor }]} />
                                <ThemedText style={[styles.recordDate, { color: secondaryColor }]}>
                                    {record.date}
                                </ThemedText>
                            </Pressable>
                        ))}
                    </ScrollView>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cardOuterWrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 12,
        marginBottom: 14,
    },
    islandCard: {
        borderRadius: 26,
        padding: 16,
        borderWidth: 1,
        elevation: 0,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headerDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    historyPill: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        minHeight: 28,
        justifyContent: 'center',
    },
    historyText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    scrollContent: {
        gap: 10,
        paddingRight: 8,
    },
    loadingContainer: {
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyContainer: {
        borderRadius: 18,
        borderWidth: 1,
        borderStyle: 'dashed',
        paddingVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    emptyText: {
        fontSize: 12,
        fontWeight: '500',
    },
    recordCard: {
        width: 125,
        padding: 14,
        borderRadius: 20,
        borderWidth: 1,
        justifyContent: 'center',
    },
    exerciseLabel: {
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 8,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    recordValue: {
        fontSize: 22,
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    recordUnit: {
        fontSize: 11,
        fontWeight: '700',
        marginLeft: 3,
        textTransform: 'uppercase',
    },
    metricUnderline: {
        height: 2.5,
        width: 22,
        borderRadius: 2,
        marginTop: 6,
        marginBottom: 8,
    },
    recordDate: {
        fontSize: 9.5,
        fontWeight: '600',
    },
});

