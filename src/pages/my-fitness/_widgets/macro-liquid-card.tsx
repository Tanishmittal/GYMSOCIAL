import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface MacroStats {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
}

interface MacroLiquidCardProps {
    stats: MacroStats;
}

export function MacroLiquidCard({ stats }: MacroLiquidCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');

    return (
        <View style={styles.container}>
            {/* Main Calories Card */}
            <LinearGradient
                colors={['#101828', '#1e293b']}
                style={[styles.mainCard, { borderColor: useThemeColor({}, 'border') }]}
            >
                <View style={styles.liquidHeader}>
                    <ThemedText style={styles.liquidTitle}>Daily Fuel</ThemedText>
                    <IconSymbol name="flame.fill" size={20} color="#F04438" />
                </View>

                <View style={styles.calWrapper}>
                    <ThemedText style={styles.calValue}>{stats.calories}</ThemedText>
                    <ThemedText style={styles.calUnit}>kcal</ThemedText>
                </View>

                {/* Progress Bar */}
                <View style={styles.progressBase}>
                    <LinearGradient
                        colors={['#F04438', '#F97066']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.progressFill, { width: '65%' }]}
                    />
                </View>
            </LinearGradient>

            {/* Macro Row */}
            <View style={styles.macroRow}>
                {/* Protein */}
                <View style={[styles.macroCard, { backgroundColor: cardBg }]}>
                    <IconSymbol name="bolt.fill" size={16} color="#12B76A" />
                    <ThemedText style={styles.macroValue}>{stats.protein}g</ThemedText>
                    <ThemedText style={[styles.macroLabel, { color: secondaryColor }]}>Protein</ThemedText>
                    <View style={[styles.miniBar, { backgroundColor: '#12B76A40' }]}>
                        <View style={[styles.miniFill, { width: '80%', backgroundColor: '#12B76A' }]} />
                    </View>
                </View>

                {/* Carbs */}
                <View style={[styles.macroCard, { backgroundColor: cardBg }]}>
                    <IconSymbol name="leaf.fill" size={16} color="#2E90FA" />
                    <ThemedText style={styles.macroValue}>{stats.carbs}g</ThemedText>
                    <ThemedText style={[styles.macroLabel, { color: secondaryColor }]}>Carbs</ThemedText>
                    <View style={[styles.miniBar, { backgroundColor: '#2E90FA40' }]}>
                        <View style={[styles.miniFill, { width: '45%', backgroundColor: '#2E90FA' }]} />
                    </View>
                </View>

                {/* Fats */}
                <View style={[styles.macroCard, { backgroundColor: cardBg }]}>
                    <IconSymbol name="drop.fill" size={16} color="#FDB022" />
                    <ThemedText style={styles.macroValue}>{stats.fats}g</ThemedText>
                    <ThemedText style={[styles.macroLabel, { color: secondaryColor }]}>Fats</ThemedText>
                    <View style={[styles.miniBar, { backgroundColor: '#FDB02240' }]}>
                        <View style={[styles.miniFill, { width: '30%', backgroundColor: '#FDB022' }]} />
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 12,
        marginBottom: 20,
    },
    mainCard: {
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
    },
    liquidHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    liquidTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },
    calWrapper: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
        marginBottom: 16,
    },
    calValue: {
        fontSize: 42,
        fontWeight: '900',
        color: '#FFF',
        letterSpacing: -1,
    },
    calUnit: {
        fontSize: 16,
        fontWeight: '600',
        color: '#94A3B8',
    },
    progressBase: {
        height: 8,
        backgroundColor: '#FFFFFF20',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    macroRow: {
        flexDirection: 'row',
        gap: 10,
    },
    macroCard: {
        flex: 1,
        borderRadius: 20,
        padding: 12,
        alignItems: 'center',
        gap: 4,
    },
    macroValue: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 4,
    },
    macroLabel: {
        fontSize: 11,
        fontWeight: '600',
        marginBottom: 6,
    },
    miniBar: {
        width: '100%',
        height: 4,
        borderRadius: 2,
        overflow: 'hidden',
    },
    miniFill: {
        height: '100%',
        borderRadius: 2,
    },
});
