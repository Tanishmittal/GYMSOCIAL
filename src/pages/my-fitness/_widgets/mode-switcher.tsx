import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

export type DashboardMode = 'TRAINING' | 'NUTRITION';

interface ModeSwitcherProps {
    mode: DashboardMode;
    onChange: (mode: DashboardMode) => void;
}

export function ModeSwitcher({ mode, onChange }: ModeSwitcherProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const surfaceColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');

    const offset = useSharedValue(0);

    useEffect(() => {
        offset.value = withSpring(mode === 'TRAINING' ? 0 : 1, {
            damping: 20,
            stiffness: 150,
        });
    }, [mode]);

    const indicatorStyle = useAnimatedStyle(() => {
        return {
            left: `${offset.value * 50}%`,
        };
    });

    return (
        <View style={[styles.container, { backgroundColor: surfaceColor }]}>
            <Animated.View style={[styles.indicator, { backgroundColor: primaryColor }, indicatorStyle]} />

            <Pressable style={styles.tab} onPress={() => onChange('TRAINING')}>
                <ThemedText style={[styles.label, mode === 'TRAINING' ? styles.activeLabel : { color: textColor }]}>
                    Training
                </ThemedText>
            </Pressable>

            <Pressable style={styles.tab} onPress={() => onChange('NUTRITION')}>
                <ThemedText style={[styles.label, mode === 'NUTRITION' ? styles.activeLabel : { color: textColor }]}>
                    Nutrition
                </ThemedText>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        height: 44,
        borderRadius: 22,
        position: 'relative',
        overflow: 'hidden',
        padding: 8,
    },
    indicator: {
        position: 'absolute',
        top: 4,
        bottom: 4,
        width: '50%',
        borderRadius: 18,
    },
    tab: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        opacity: 0.6,
        padding: 8,
    },
    activeLabel: {
        color: '#FFF',
        fontWeight: '600',
        opacity: 1,
    },
});
