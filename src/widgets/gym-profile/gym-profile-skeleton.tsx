import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useEffect, useState } from 'react';
import { Animated, DimensionValue, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface SkeletonBlockProps {
    width: DimensionValue;
    height: DimensionValue;
    borderRadius?: number;
    style?: any;
}

function SkeletonBlock({ width, height, borderRadius = 8, style }: SkeletonBlockProps) {
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const [opacity] = useState(() => new Animated.Value(0.25));

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, {
                    toValue: 0.6,
                    duration: 750,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0.25,
                    duration: 750,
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
                    borderColor: border,
                    opacity,
                },
                style,
            ]}
        />
    );
}

export function GymProfileSkeleton() {
    const insets = useSafeAreaInsets();
    const backgroundColor = useThemeColor({}, 'background');
    const border = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    return (
        <View style={[styles.container, { backgroundColor }]}>
            {/* 1. Hero Cover Skeleton */}
            <View style={styles.heroWrapper}>
                <SkeletonBlock width="100%" height={210} borderRadius={0} />
                <View style={[styles.topBar, { top: Math.max(insets.top, 20) }]}>
                    <SkeletonBlock width={40} height={40} borderRadius={20} />
                    <View style={{ flex: 1 }} />
                    <SkeletonBlock width={40} height={40} borderRadius={20} />
                </View>
            </View>

            {/* 2. Info Card Skeleton */}
            <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor: border }]}>
                <SkeletonBlock width={64} height={64} borderRadius={16} />
                <View style={styles.infoContent}>
                    <SkeletonBlock width="65%" height={20} borderRadius={6} />
                    <SkeletonBlock width="85%" height={14} borderRadius={4} />
                    <SkeletonBlock width="40%" height={12} borderRadius={4} />
                </View>
            </View>

            {/* 3. Action Buttons Skeleton */}
            <View style={styles.actionsRow}>
                <SkeletonBlock width="45%" height={42} borderRadius={12} />
                <SkeletonBlock width="52%" height={42} borderRadius={12} />
            </View>

            {/* 4. Quick Stats Skeleton */}
            <View style={styles.statsRow}>
                <SkeletonBlock width="31%" height={56} borderRadius={12} />
                <SkeletonBlock width="31%" height={56} borderRadius={12} />
                <SkeletonBlock width="31%" height={56} borderRadius={12} />
            </View>

            {/* 5. 4-Tab Segmented Bar Skeleton */}
            <View style={styles.tabsWrapper}>
                <SkeletonBlock width="100%" height={44} borderRadius={14} />
            </View>

            {/* 6. Content Card Skeleton */}
            <View style={styles.contentCards}>
                <SkeletonBlock width="100%" height={110} borderRadius={16} />
                <SkeletonBlock width="100%" height={140} borderRadius={16} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    heroWrapper: {
        width: '100%',
        height: 210,
        position: 'relative',
    },
    topBar: {
        position: 'absolute',
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 10,
    },
    block: {
        borderWidth: 1,
    },
    infoCard: {
        marginHorizontal: 16,
        marginTop: 16,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    infoContent: {
        flex: 1,
        gap: 8,
    },
    actionsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginHorizontal: 16,
        marginTop: 14,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginHorizontal: 16,
        marginTop: 12,
    },
    tabsWrapper: {
        marginHorizontal: 16,
        marginTop: 14,
    },
    contentCards: {
        marginHorizontal: 16,
        marginTop: 14,
        gap: 12,
    },
});
