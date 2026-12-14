import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

/**
 * BarbellLogo - A minimalist "Double Plate" branding
 */
export function BarbellLogo() {
    const breathe = useSharedValue(0);
    const textColor = useThemeColor({}, 'text');

    useEffect(() => {
        breathe.value = withRepeat(
            withSequence(
                withTiming(1, { duration: 2500 }),
                withTiming(0, { duration: 2500 })
            ),
            -1,
            true
        );
    }, [breathe]);

    const leftPlateStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: -4 * breathe.value }]
    }));

    const rightPlateStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: 4 * breathe.value }]
    }));

    return (
        <View style={styles.logoContainer}>
            {/* Left Plates - One small, one big */}
            <Animated.View
                entering={FadeInLeft.delay(400).duration(1000).springify()}
                style={[styles.stack, leftPlateStyle]}
            >
                <Plate h={14} w={3} />
                <Plate h={28} w={6} />
                <Plate h={48} w={10} main />
            </Animated.View>

            {/* Branded Text */}
            <Animated.View
                entering={ZoomIn.delay(800).duration(800).springify()}
                style={styles.brandWrapper}
            >
                <ThemedText style={[styles.gymText, { color: textColor }]}>GYMSOCIAL</ThemedText>
            </Animated.View>

            {/* Right Plates - One big, one small */}
            <Animated.View
                entering={FadeInRight.delay(400).duration(1000).springify()}
                style={[styles.stack, rightPlateStyle]}
            >
                <Plate h={48} w={10} main />
                <Plate h={28} w={6} />
                <Plate h={14} w={3} />
            </Animated.View>
        </View>
    );
}

function Plate({ h, w, main }: { h: number; w: number; main?: boolean }) {
    const isDark = useColorScheme() === 'dark';
    const colors: [string, string, string] = main
        ? (isDark ? ['#E4E7EC', '#98A2B3', '#667085'] : ['#475467', '#1D2939', '#475467'])
        : (isDark ? ['#98A2B3', '#475467', '#344054'] : ['#98A2B3', '#667085', '#98A2B3']);

    return (
        <LinearGradient
            colors={colors}
            style={{
                height: h,
                width: w,
                borderRadius: 2,
                opacity: main ? 1 : 0.6
            }}
        />
    );
}

const styles = StyleSheet.create({
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        height: 100,
    },
    stack: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    brandWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    gymText: {
        fontSize: 28,
        fontWeight: '500',
        color: '#101828',
        letterSpacing: 4,
        lineHeight: 36,
    },
});
