import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface VitalSignCardProps {
    profile: any;
}

export function VitalSignCard({ profile }: VitalSignCardProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    if (!profile) return null;

    const stats = [
        { label: 'AGE', value: profile.age || '--', unit: 'yrs', icon: 'person.fill' },
        { label: 'HEIGHT', value: profile.height || '--', unit: 'cm', icon: 'ruler.fill' },
        { label: 'WEIGHT', value: profile.weight || '--', unit: 'kg', icon: 'scalemass.fill' },
    ];

    return (
        <View style={[styles.container, { backgroundColor: cardColor, borderColor }]}>
            <View style={styles.topRow}>
                <View style={styles.mainInfo}>
                    <ThemedText style={styles.title}>VITAL SIGNS</ThemedText>
                    <View style={styles.goalBadge}>
                        <ThemedText style={[styles.goalText, { color: primaryColor }]}>
                            {profile.fitnessGoal?.toUpperCase() || 'MAINTENANCE'}
                        </ThemedText>
                    </View>
                </View>
                <IconSymbol name="waveform.path.ecg" size={20} color={primaryColor} opacity={0.6} />
            </View>

            <View style={styles.statsRow}>
                {stats.map((stat, index) => (
                    <View key={stat.label} style={[styles.statItem, index < stats.length - 1 && { borderRightWidth: 1, borderRightColor: borderColor }]}>
                        <View style={styles.statHeader}>
                            <IconSymbol name={stat.icon as any} size={12} color={secondaryText} />
                            <ThemedText style={styles.statLabel}>{stat.label}</ThemedText>
                        </View>
                        <View style={styles.statValueRow}>
                            <ThemedText style={styles.statValue}>{stat.value}</ThemedText>
                            <ThemedText style={styles.statUnit}>{stat.unit}</ThemedText>
                        </View>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    mainInfo: {
        gap: 6,
    },
    title: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 1,
        opacity: 0.5,
    },
    goalBadge: {
        backgroundColor: 'rgba(52, 199, 89, 0.1)', // Subtle green background
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    goalText: {
        fontSize: 12,
        fontWeight: '800',
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    statHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 9,
        fontWeight: '700',
        opacity: 0.6,
    },
    statValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 2,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '900',
    },
    statUnit: {
        fontSize: 10,
        fontWeight: '600',
        opacity: 0.5,
    },
});
