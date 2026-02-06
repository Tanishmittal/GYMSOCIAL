import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    interpolate,
    useAnimatedProps,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Stop, LinearGradient as SvgGradient } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HaloCalorieRingProps {
    readiness: number;
    caloriesConsumed: number;
    calorieTarget: number;
    label?: string;
}

export function HaloCalorieRing({ readiness, caloriesConsumed, calorieTarget, label = 'COMMAND CENTER' }: HaloCalorieRingProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    const caloriePercentage = Math.min(1, caloriesConsumed / (calorieTarget || 2000));
    const remainingCalories = Math.max(0, calorieTarget - caloriesConsumed);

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
                        stroke="rgba(255,255,255,0.05)"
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
                    <View style={[styles.glassCircle, { backgroundColor: cardBg, borderColor: 'rgba(255,255,255,0.1)' }]}>
                        <LinearGradient
                            colors={['transparent', 'rgba(255,255,255,0.03)', 'transparent']}
                            style={StyleSheet.absoluteFill}
                        />

                        <View style={styles.content}>
                            <ThemedText style={styles.remainingValue}>{remainingCalories}</ThemedText>
                            <ThemedText style={styles.remainingUnit}>LEFT</ThemedText>

                            <View style={[styles.readinessTag, { backgroundColor: statusColor + '20' }]}>
                                <ThemedText style={[styles.readinessText, { color: statusColor }]}>
                                    {readiness}% READY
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
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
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
        marginTop: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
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
