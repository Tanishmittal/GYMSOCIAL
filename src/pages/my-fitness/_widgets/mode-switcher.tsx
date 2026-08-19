import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, useColorScheme, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

export type DashboardMode = 'TRAINING' | 'NUTRITION';

interface ModeSwitcherProps {
    mode: DashboardMode;
    onChange: (mode: DashboardMode) => void;
}

const SWITCHER_WIDTH = 180;
const PADDING = 3;
const TAB_WIDTH = (SWITCHER_WIDTH - PADDING * 2) / 2; // 87px

export function ModeSwitcher({ mode, onChange }: ModeSwitcherProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const primaryColor = useThemeColor({}, 'primary');
    const surfaceColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');

    // In dark mode: primary is #FFF, active text should be #000. In light mode: primary is #000, active text #FFF.
    const activeTextColor = isDark ? '#000000' : '#FFFFFF';

    const offset = useSharedValue(mode === 'TRAINING' ? 0 : 1);

    useEffect(() => {
        offset.value = withSpring(mode === 'TRAINING' ? 0 : 1, {
            damping: 20,
            stiffness: 160,
        });
    }, [mode]);

    const indicatorStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateX: offset.value * TAB_WIDTH }],
        };
    });

    return (
        <View style={[styles.container, { backgroundColor: surfaceColor, borderColor }]}>
            <Animated.View style={[styles.indicator, { backgroundColor: primaryColor }, indicatorStyle]} />

            <Pressable style={styles.tab} onPress={() => onChange('TRAINING')}>
                <ThemedText
                    style={[
                        styles.label,
                        mode === 'TRAINING' ? [styles.activeLabel, { color: activeTextColor }] : { color: textColor }
                    ]}
                >
                    Training
                </ThemedText>
            </Pressable>

            <Pressable style={styles.tab} onPress={() => onChange('NUTRITION')}>
                <ThemedText
                    style={[
                        styles.label,
                        mode === 'NUTRITION' ? [styles.activeLabel, { color: activeTextColor }] : { color: textColor }
                    ]}
                >
                    Nutrition
                </ThemedText>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        width: SWITCHER_WIDTH,
        height: 42,
        borderRadius: 21,
        position: 'relative',
        borderWidth: 1,
        padding: PADDING,
    },
    indicator: {
        position: 'absolute',
        top: PADDING,
        bottom: PADDING,
        left: PADDING,
        width: TAB_WIDTH,
        borderRadius: 18,
    },
    tab: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        opacity: 0.6,
    },
    activeLabel: {
        fontWeight: '800',
        opacity: 1,
    },
});
