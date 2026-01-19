import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

interface StatStepProps {
    label: string;
    value: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
}

function StatBox({ label, value, icon, color }: StatStepProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={[styles.statBox, { backgroundColor: cardColor, borderColor }]}>
            <View style={[styles.iconCircle, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <ThemedText style={styles.statValue}>{value}</ThemedText>
            <ThemedText style={styles.statLabel}>{label}</ThemedText>
        </View>
    );
}

export function StatsOverview() {
    return (
        <View style={styles.container}>
            <StatBox
                label="Workouts"
                value="14"
                icon="barbell"
                color="#7F56D9"
            />
            <StatBox
                label="Volume (kg)"
                value="142k"
                icon="stats-chart"
                color="#F04438"
            />
            <StatBox
                label="Hours"
                value="22.5"
                icon="time"
                color="#12B76A"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 20,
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
