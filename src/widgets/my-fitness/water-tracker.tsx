import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface WaterTrackerProps {
    /** Current water amount in liters (e.g. 1.5 = 1500ml) */
    glasses: number;
    /** Callback when user taps a glass */
    onSetGlasses: (liters: number) => void;
    /** Goal in ml (default 3000) */
    goalMl?: number;
    /** Visual variant */
    variant?: 'compact' | 'full';
}

/**
 * Shared water tracker widget used in MyFitnessPage and LogNutritionPage.
 * Displays 12 tappable droplet icons representing 250ml each (total 3L).
 */
export function WaterTracker({
    glasses,
    onSetGlasses,
    goalMl = 3000,
    variant = 'full'
}: WaterTrackerProps) {
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const currentMl = glasses * 1000;
    const glassCount = 12;
    const mlPerGlass = goalMl / glassCount;
    const filledGlasses = Math.floor(currentMl / mlPerGlass);

    return (
        <View style={styles.container}>
            {variant === 'full' && (
                <View style={styles.header}>
                    <ThemedText style={{ color: secondaryText }}>
                        {currentMl.toFixed(0)}ml / {goalMl}ml
                    </ThemedText>
                </View>
            )}
            <View style={styles.row}>
                {Array.from({ length: glassCount }).map((_, i) => {
                    const isFilled = i < filledGlasses;
                    return (
                        <TouchableOpacity
                            key={i}
                            onPress={() => onSetGlasses((i + 1) * (mlPerGlass / 1000))}
                            style={[
                                styles.glass,
                                variant === 'compact' && styles.glassCompact,
                                {
                                    backgroundColor: isFilled ? '#2E90FA' : '#F2F4F7',
                                    borderColor: isFilled ? '#2E90FA' : borderColor
                                }
                            ]}
                        >
                            <IconSymbol
                                name="drop.fill"
                                size={variant === 'compact' ? 12 : 14}
                                color={isFilled ? '#FFF' : '#98A2B3'}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    glass: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    glassCompact: {
        width: 28,
        height: 28,
        borderRadius: 14,
    },
});
