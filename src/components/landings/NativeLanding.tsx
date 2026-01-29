import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import {
    Image,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    FadeInLeft,
    FadeInRight,
    FadeInUp,
    ZoomIn,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * BarbellLogo - A minimalist "Double Plate" branding
 */
function BarbellLogo() {
    const breathe = useSharedValue(0);

    useEffect(() => {
        breathe.value = withRepeat(
            withSequence(
                withTiming(1, { duration: 2500 }),
                withTiming(0, { duration: 2500 })
            ),
            -1,
            true
        );
    }, []);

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
                <ThemedText style={styles.gymText}>GYMSOCIAL</ThemedText>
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
    return (
        <LinearGradient
            colors={main ? ['#98A2B3', '#475467', '#98A2B3'] : ['#98A2B3', '#475467', '#98A2B3']}
            style={{
                height: h,
                width: w,
                borderRadius: 2,
                opacity: main ? 1 : 0.6
            }}
        />
    );
}

export function NativeLanding() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <ThemedView style={styles.container}>
            <StatusBar style="dark" />

            <View style={[styles.main, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]}>
                {/* Brand Area */}
                <Animated.View entering={FadeInUp.duration(800).delay(200)} style={styles.header}>
                    <BarbellLogo />
                </Animated.View>

                {/* Content Area - Mirroring Web Left Side */}
                <View style={styles.content}>
                    <Animated.View entering={FadeInUp.duration(800).delay(300)} style={styles.badge}>
                        <View style={styles.liveDot} />
                        <ThemedText style={styles.badgeText}>LIVE COMMUNITY</ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(400)}>
                        <ThemedText style={styles.headline}>
                            Train{'\n'}Connected{'\n'}
                            <ThemedText style={[styles.headline, { color: '#98A2B3' }]}>Not Alone</ThemedText>
                        </ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(500)}>
                        <ThemedText style={[styles.subhead, { color: secondaryColor }]}>
                            The first social network built exclusively for Fitness Enthusiasts.
                        </ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(600)} style={styles.statBox}>
                        <View style={styles.avatarPile}>
                            <Image source={{ uri: 'https://i.pravatar.cc/100?img=11' }} style={styles.pileAvatar} />
                            <Image source={{ uri: 'https://i.pravatar.cc/100?img=12' }} style={[styles.pileAvatar, { marginLeft: -12 }]} />
                            <Image source={{ uri: 'https://i.pravatar.cc/100?img=13' }} style={[styles.pileAvatar, { marginLeft: -12 }]} />
                        </View>
                        <ThemedText style={styles.statText}>+420k Members</ThemedText>
                    </Animated.View>
                </View>

                {/* Action Area */}
                <Animated.View entering={FadeInUp.duration(800).delay(800)} style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: '#000' }]}
                        activeOpacity={0.8}
                        onPress={() => router.push({ pathname: '/(auth)/login', params: { mode: 'signup' } })}
                    >
                        <ThemedText style={styles.primaryBtnText}>GET STARTED</ThemedText>
                    </TouchableOpacity>

                    <ThemedText style={styles.disclaimerText}>
                        By continuing you agree to the Terms of Service
                    </ThemedText>
                </Animated.View>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    main: {
        flex: 1,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    header: {
        alignItems: 'center',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        height: 100, // Increased to prevent clipping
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
        fontSize: 28,             // Slightly smaller for sophistication
        fontWeight: '500',        // Lighter, more minimalist weight
        color: '#101828',
        letterSpacing: 4,         // Wide tracking for a luxury/minimalist feel
        lineHeight: 36,
    },
    socialText: {
        fontSize: 28,
        fontWeight: '500',
        color: '#101828',
        letterSpacing: 4,
        lineHeight: 36,
    },
    content: {
        alignItems: 'center',
        width: '100%',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F5F5F7',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 100,
        marginBottom: 24,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#34C759',
    },
    badgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#666',
        letterSpacing: 0.5,
    },
    headline: {
        fontSize: 48,
        fontWeight: '900',
        lineHeight: 48,
        letterSpacing: -2,
        color: '#101828',
        textAlign: 'center',
        marginBottom: 20,
    },
    subhead: {
        fontSize: 17,
        lineHeight: 26,
        fontWeight: '400',
        textAlign: 'center',
        opacity: 0.7,
        marginBottom: 32,
    },
    statBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 10,
    },
    avatarPile: {
        flexDirection: 'row',
    },
    pileAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#FFF',
    },
    statText: {
        fontWeight: 'bold',
        fontSize: 14,
        color: '#101828',
    },
    footer: {
        width: '100%',
        alignItems: 'center',
    },
    primaryBtn: {
        width: '100%',
        height: 60,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    primaryBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    disclaimerText: {
        fontSize: 12,
        opacity: 0.3,
        textAlign: 'center',
    },
});
