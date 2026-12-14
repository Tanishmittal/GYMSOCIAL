import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useEffect, useState } from 'react';
import { Animated, DimensionValue, StyleSheet, View } from 'react-native';

interface SkeletonBlockProps {
    width: DimensionValue;
    height: DimensionValue;
    borderRadius?: number;
    style?: any;
}

export function SkeletonBlock({ width, height, borderRadius = 8, style }: SkeletonBlockProps) {
    const cardBg = useThemeColor({}, 'card');
    const [opacity] = useState(() => new Animated.Value(0.3));

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, {
                    toValue: 0.7,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0.3,
                    duration: 800,
                    useNativeDriver: true,
                }),
            ])
        );
        pulse.start();
        return () => pulse.stop();
    }, [opacity]);

    return (
        <Animated.View
            style={[
                styles.block,
                {
                    width,
                    height,
                    borderRadius,
                    backgroundColor: cardBg,
                    opacity,
                },
                style,
            ]}
        />
    );
}

export function DiscoverSkeleton() {
    return (
        <View style={styles.container}>
            {/* Hero spotlight skeleton */}
            <View style={styles.section}>
                <SkeletonBlock width="100%" height={160} borderRadius={20} />
            </View>

            {/* Section 1 header */}
            <View style={styles.sectionHeader}>
                <SkeletonBlock width={140} height={20} borderRadius={6} />
                <SkeletonBlock width={50} height={16} borderRadius={4} />
            </View>
            {/* Horizontal gym cards */}
            <View style={styles.horizontalRow}>
                <SkeletonBlock width={260} height={180} borderRadius={16} style={{ marginRight: 12 }} />
                <SkeletonBlock width={260} height={180} borderRadius={16} style={{ marginRight: 12 }} />
            </View>

            {/* Section 2 header */}
            <View style={styles.sectionHeader}>
                <SkeletonBlock width={160} height={20} borderRadius={6} />
                <SkeletonBlock width={50} height={16} borderRadius={4} />
            </View>
            {/* Horizontal people cards */}
            <View style={styles.horizontalRow}>
                <SkeletonBlock width={140} height={190} borderRadius={16} style={{ marginRight: 12 }} />
                <SkeletonBlock width={140} height={190} borderRadius={16} style={{ marginRight: 12 }} />
                <SkeletonBlock width={140} height={190} borderRadius={16} style={{ marginRight: 12 }} />
            </View>

            {/* Section 3 header */}
            <View style={styles.sectionHeader}>
                <SkeletonBlock width={150} height={20} borderRadius={6} />
                <SkeletonBlock width={50} height={16} borderRadius={4} />
            </View>
            {/* Grid skeleton */}
            <View style={styles.gridRow}>
                <SkeletonBlock width="48%" height={160} borderRadius={16} />
                <SkeletonBlock width="48%" height={160} borderRadius={16} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        paddingTop: 8,
    },
    block: {
        overflow: 'hidden',
    },
    section: {
        marginBottom: 20,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        marginTop: 8,
    },
    horizontalRow: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    gridRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
});
