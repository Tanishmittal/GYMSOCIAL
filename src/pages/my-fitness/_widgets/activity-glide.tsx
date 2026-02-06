import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    useAnimatedProps,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface ActivityGlideProps {
    data?: number[];
    height?: number;
}

export function ActivityGlide({ data = [20, 45, 28, 80, 42, 90, 65], height = 100 }: ActivityGlideProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    const progress = useSharedValue(0);

    useEffect(() => {
        progress.value = withTiming(1, { duration: 1500 });
    }, []);

    // Simple path generator for area chart
    const generatePath = (pts: number[], isArea = false) => {
        const width = 300;
        const xStep = width / (pts.length - 1);

        // Normalize points to height
        const normalized = pts.map(p => height - (p / 100) * height);

        let path = `M 0 ${normalized[0]}`;

        // Use smooth curves (Cubic Bezier)
        for (let i = 0; i < normalized.length - 1; i++) {
            const x1 = i * xStep;
            const y1 = normalized[i];
            const x2 = (i + 1) * xStep;
            const y2 = normalized[i + 1];

            const cp1x = x1 + xStep / 2;
            const cp2x = x2 - xStep / 2;

            path += ` C ${cp1x} ${y1}, ${cp2x} ${y2}, ${x2} ${y2}`;
        }

        if (isArea) {
            path += ` L 300 ${height} L 0 ${height} Z`;
        }

        return path;
    };

    const linePath = generatePath(data);
    const areaPath = generatePath(data, true);

    const animatedProps = useAnimatedProps(() => ({
        strokeDashoffset: (1 - progress.value) * 1000, // Arbitrary large dash
    }));

    return (
        <View style={[styles.container, { height }]}>
            <Svg width="100%" height={height} viewBox={`0 0 300 ${height}`}>
                <Defs>
                    <LinearGradient id="areaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <Stop offset="0%" stopColor={primaryColor} stopOpacity="0.4" />
                        <Stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
                    </LinearGradient>
                </Defs>

                {/* Area Background */}
                <Path d={areaPath} fill="url(#areaGrad)" />

                {/* Smooth Line */}
                <Path
                    d={linePath}
                    stroke={primaryColor}
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                />

                {/* Pulse Glow at peak */}
                <View style={{ position: 'absolute', top: 10, right: 30 }}>
                    <View style={[styles.pulse, { backgroundColor: primaryColor }]} />
                </View>
            </Svg>

            <View style={styles.labels}>
                <ThemedText style={styles.timeLabel}>6AM</ThemedText>
                <ThemedText style={styles.timeLabel}>12PM</ThemedText>
                <ThemedText style={styles.timeLabel}>6PM</ThemedText>
                <ThemedText style={styles.timeLabel}>12AM</ThemedText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        marginTop: 10,
    },
    labels: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
        paddingHorizontal: 4,
    },
    timeLabel: {
        fontSize: 9,
        fontWeight: '900',
        opacity: 0.3,
        letterSpacing: 1,
    },
    pulse: {
        width: 6,
        height: 6,
        borderRadius: 3,
        shadowColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 10,
    }
});
