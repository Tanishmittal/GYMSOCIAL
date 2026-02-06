import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withTiming
} from 'react-native-reanimated';

interface HolographicReadinessProps {
    percentage: number;
    label: string;
}

export function HolographicReadiness({ percentage, label }: HolographicReadinessProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    const pulse = useSharedValue(0);
    const rotation = useSharedValue(0);

    useEffect(() => {
        pulse.value = withRepeat(
            withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        );
        rotation.value = withRepeat(
            withTiming(1, { duration: 10000, easing: Easing.linear }),
            -1,
            false
        );
    }, []);

    const outerPulseStyle = useAnimatedStyle(() => ({
        transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.05]) }],
        opacity: interpolate(pulse.value, [0, 1], [0.3, 0.6]),
    }));

    const innerRingStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value * 360}deg` }],
    }));

    const statusColor = percentage > 80 ? primaryColor : percentage > 50 ? '#FDB022' : '#F04438';

    return (
        <View style={styles.container}>
            <View style={styles.visualStack}>
                {/* Background Shadow/Glow */}
                <Animated.View style={[styles.glowRing, outerPulseStyle, { borderColor: statusColor }]} />

                {/* Main Glass Circle */}
                <View style={[styles.mainCircle, { backgroundColor: cardBg }]}>
                    <LinearGradient
                        colors={['transparent', 'rgba(255,255,255,0.05)', 'transparent']}
                        style={StyleSheet.absoluteFill}
                    />

                    {/* Rotating Tech Detail */}
                    <Animated.View style={[styles.techDetail, innerRingStyle]}>
                        <View style={[styles.notch, { backgroundColor: statusColor }]} />
                    </Animated.View>

                    {/* Value Display */}
                    <View style={styles.content}>
                        <ThemedText style={[styles.value, { color: statusColor }]}>{percentage}</ThemedText>
                        <ThemedText style={styles.unit}>%</ThemedText>
                    </View>
                </View>
            </View>

            <View style={styles.footer}>
                <ThemedText style={styles.label}>{label.toUpperCase()}</ThemedText>
                <View style={styles.scanlineBase}>
                    <Animated.View
                        style={[
                            styles.scanlineFill,
                            { width: `${percentage}%`, backgroundColor: statusColor }
                        ]}
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    visualStack: {
        width: 140,
        height: 140,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    glowRing: {
        position: 'absolute',
        width: 130,
        height: 130,
        borderRadius: 65,
        borderWidth: 2,
    },
    mainCircle: {
        width: 110,
        height: 110,
        borderRadius: 55,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        overflow: 'hidden',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    techDetail: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        padding: 4,
    },
    notch: {
        width: 10,
        height: 2,
        borderRadius: 1,
        alignSelf: 'center',
    },
    content: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    value: {
        fontSize: 36,
        fontWeight: '900',
    },
    unit: {
        fontSize: 14,
        fontWeight: '700',
        opacity: 0.6,
        marginLeft: 2,
    },
    footer: {
        marginTop: 20,
        alignItems: 'center',
        width: '80%',
    },
    label: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 2,
        opacity: 0.5,
        marginBottom: 8,
    },
    scanlineBase: {
        height: 2,
        width: '100%',
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 1,
        overflow: 'hidden',
    },
    scanlineFill: {
        height: '100%',
    },
});
