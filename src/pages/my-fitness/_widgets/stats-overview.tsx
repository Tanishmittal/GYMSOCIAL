import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface StatStepProps {
    label: string;
    value: string;
    icon: IconSymbolName;
    color: string;
}

function StatBox({ label, value, icon, color }: StatStepProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={[styles.statBox, { backgroundColor: cardColor, borderColor }]}>
            <View style={[styles.iconCircle, { backgroundColor: color + '15' }]}>
                <IconSymbol name={icon} size={20} color={color} />
            </View>
            <ThemedText style={styles.statValue}>{value}</ThemedText>
            <ThemedText style={styles.statLabel}>{label}</ThemedText>
        </View>
    );
}

interface StatsOverviewProps {
    userId?: string;
}

export function StatsOverview({ userId }: StatsOverviewProps) {
    const [stats, setStats] = useState({ workouts: 0, volume: 0, hours: 0 });
    const [loading, setLoading] = useState(true);
    const primaryColor = useThemeColor({}, 'primary');

    useEffect(() => {
        if (!userId) {
            setLoading(false);
            return;
        }

        const loadStats = async () => {
            setLoading(true);
            try {
                const { data } = await FitnessService.getWorkoutStats(userId);
                if (data) setStats(data);
            } finally {
                setLoading(false);
            }
        };

        loadStats();
    }, [userId]);

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', height: 100 }]}>
                <ActivityIndicator color={primaryColor} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatBox
                label="Workouts"
                value={String(stats.workouts)}
                icon="barbell.fill"
                color={primaryColor}
            />
            <StatBox
                label="Volume (kg)"
                value={stats.volume > 1000 ? `${(stats.volume / 1000).toFixed(1)}k` : String(stats.volume)}
                icon="chart.bar.fill"
                color="#F04438"
            />
            <StatBox
                label="Hours"
                value={String(stats.hours)}
                icon="clock.fill"
                color="#12B76A"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
        gap: 12,
    },
    statBox: {
        flex: 1,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    statLabel: {
        fontSize: 12,
        color: '#667085',
        marginTop: 2,
    },
});
