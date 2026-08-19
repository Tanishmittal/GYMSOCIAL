import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface Macro {
    label: string;
    value: number;
    target: number;
    color: string;
    icon: string;
}

interface MacroPillGridProps {
    stats?: {
        protein?: number;
        carbs?: number;
        fats?: number;
    };
    targets?: {
        protein?: number;
        carbs?: number;
        fats?: number;
    };
}

export function MacroPillGrid({ stats, targets }: MacroPillGridProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const proVal = stats?.protein || 0;
    const carbVal = stats?.carbs || 0;
    const fatVal = stats?.fats || 0;

    const proTarget = targets?.protein || 150;
    const carbTarget = targets?.carbs || 200;
    const fatTarget = targets?.fats || 60;

    const macros: Macro[] = [
        { label: 'PRO', value: proVal, target: proTarget, color: '#12B76A', icon: 'bolt.fill' },
        { label: 'CARB', value: carbVal, target: carbTarget, color: '#2E90FA', icon: 'leaf.fill' },
        { label: 'FAT', value: fatVal, target: fatTarget, color: '#FDB022', icon: 'drop.fill' },
    ];

    return (
        <View style={styles.container}>
            {macros.map((m) => {
                const percentage = Math.min(1, Math.max(0, m.value / (m.target || 100)));

                return (
                    <View key={m.label} style={[styles.pillCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.pillTrack}>
                            {/* The Progress Fill */}
                            <View style={[styles.pillFillBase, { backgroundColor: m.color + '20' }]}>
                                <LinearGradient
                                    colors={[m.color, m.color + '80']}
                                    style={[styles.pillFill, { height: `${percentage * 100}%` }]}
                                />
                            </View>
                        </View>

                        <View style={styles.info}>
                            <IconSymbol name={m.icon as any} size={14} color={m.color} />
                            <ThemedText style={styles.value}>{m.value}g</ThemedText>
                            <ThemedText style={[styles.label, { color: secondaryText }]}>{m.label}</ThemedText>
                        </View>
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 10,
        height: 160,
    },
    pillCard: {
        flex: 1,
        borderRadius: 24,
        padding: 10,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    pillTrack: {
        width: 14,
        height: '100%',
        borderRadius: 10,
        overflow: 'hidden',
        justifyContent: 'flex-end',
    },
    pillFillBase: {
        width: '100%',
        height: '100%',
        borderRadius: 10,
        overflow: 'hidden',
        justifyContent: 'flex-end',
    },
    pillFill: {
        width: '100%',
        borderRadius: 10,
    },
    info: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    value: {
        fontSize: 16,
        fontWeight: '900',
        marginTop: 4,
    },
    label: {
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 1,
    },
});
