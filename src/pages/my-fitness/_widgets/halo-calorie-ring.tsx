import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import Animated, {
    Easing,
    interpolate,
    useAnimatedProps,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HaloCalorieRingProps {
    readiness?: number;
    caloriesConsumed?: number;
    calorieTarget?: number;
    label?: string;
}

export function HaloCalorieRing({
    readiness = 100,
    caloriesConsumed = 0,
    calorieTarget = 2000,
    label = 'COMMAND CENTER'
}: HaloCalorieRingProps) {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    const safeTarget = calorieTarget || 2000;
    const safeConsumed = caloriesConsumed || 0;
    const caloriePercentage = Math.min(1, Math.max(0, safeConsumed / safeTarget));
    const remainingCalories = Math.max(0, safeTarget - safeConsumed);

    // Animations
    const pulse = useSharedValue(0);
    const rotation = useSharedValue(0);
    const progress = useSharedValue(0);

    useEffect(() => {
        pulse.value = withRepeat(
            withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        );
        rotation.value = withRepeat(
            withTiming(1, { duration: 15000, easing: Easing.linear }),
            -1,
            false
        );
        progress.value = withTiming(caloriePercentage, { duration: 1500 });
    }, [caloriePercentage]);

    const circumference = 2 * Math.PI * 70;

    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: circumference * (1 - progress.value),
    }));

    const innerPulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.03]) }],
        opacity: interpolate(pulse.value, [0, 1], [0.8, 1]),
    }));

    const statusColor = readiness > 80 ? primaryColor : readiness > 50 ? '#FDB022' : '#F04438';
    const trackColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
    const circleBorder = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';

    return (
        <View style={styles.container}>
            <View style={styles.ringWrapper}>
                {/* SVG Calorie Ring */}
                <Svg width={160} height={160} style={styles.svg}>
                    <Defs>
                        <SvgGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <Stop offset="0%" stopColor={primaryColor} />
                            <Stop offset="100%" stopColor={accentColor} />
                        </SvgGradient>
                    </Defs>
                    {/* Background Track */}
                    <Circle
                        cx="80"
                        cy="80"
                        r="70"
                        stroke={trackColor}
                        strokeWidth="8"
                        fill="transparent"
                    />
                    {/* Progress Ring */}
                    <AnimatedCircle
                        cx="80"
                        cy="80"
                        r="70"
                        stroke="url(#grad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="transparent"
                        strokeDasharray={circumference}
                        animatedProps={animatedProps}
                        rotation="-90"
                        origin="80, 80"
                    />
                </Svg>

                {/* Inner Readiness Core */}
                <Animated.View style={[styles.core, innerPulseStyle]}>
                    <View style={[styles.glassCircle, { backgroundColor: cardBg, borderColor: circleBorder }]}>
                        <LinearGradient
                            colors={isDark ? ['transparent', 'rgba(255,255,255,0.03)', 'transparent'] : ['transparent', 'rgba(0,0,0,0.02)', 'transparent']}
                            style={StyleSheet.absoluteFill}
                        />

                        <View style={styles.content}>
                            <ThemedText style={styles.remainingValue}>{remainingCalories}</ThemedText>
                            <ThemedText style={styles.remainingUnit}>LEFT</ThemedText>

                            <View style={[styles.readinessTag, { backgroundColor: statusColor + '20' }]}>
                                <ThemedText style={[styles.readinessText, { color: statusColor }]}>
                                    {Math.round(readiness)}% READY
                                </ThemedText>
                            </View>
                        </View>
                    </View>
                </Animated.View>
            </View>

            <ThemedText style={styles.bottomLabel}>{label}</ThemedText>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
    },
    ringWrapper: {
        width: 160,
        height: 160,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    svg: {
        position: 'absolute',
    },
    core: {
        width: 120,
        height: 120,
        alignItems: 'center',
        justifyContent: 'center',
    },
    glassCircle: {
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 1,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
    },
    content: {
        alignItems: 'center',
    },
    remainingValue: {
        fontSize: 32,
        fontWeight: '900',
        letterSpacing: -1,
    },
    remainingUnit: {
        fontSize: 10,
        fontWeight: '900',
        opacity: 0.5,
        letterSpacing: 1,
        marginTop: -4,
    },
    readinessTag: {
        marginTop: 6,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    readinessText: {
        fontSize: 10,
        fontWeight: '900',
    },
    bottomLabel: {
        marginTop: 15,
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 2,
        opacity: 0.4,
    },
});
