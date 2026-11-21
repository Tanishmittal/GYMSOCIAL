import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    FadeInUp
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BarbellLogo } from './_widgets';

export function NativeLandingPage() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    return (
        <ThemedView style={styles.container}>
            <StatusBar style={isDark ? 'light' : 'dark'} />

            <View style={[styles.main, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
                {/* Brand Area */}
                <Animated.View entering={FadeInUp.duration(800).delay(200)} style={styles.header}>
                    <BarbellLogo />
                </Animated.View>

                {/* Content Area */}
                <View style={styles.content}>
                    <Animated.View entering={FadeInUp.duration(800).delay(300)} style={[styles.badge, { backgroundColor: isDark ? '#1C1C1E' : '#F5F5F7' }]}>
                        <View style={styles.liveDot} />
                        <ThemedText style={[styles.badgeText, { color: isDark ? '#A3A3A3' : '#666' }]}>LIVE COMMUNITY</ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(400)}>
                        <ThemedText style={[styles.headline, { color: textColor }]}>
                            Train{'\n'}Connected{'\n'}
                            <ThemedText style={[styles.headline, { color: isDark ? '#667085' : '#98A2B3' }]}>Not Alone</ThemedText>
                        </ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(500)}>
                        <ThemedText style={[styles.subhead, { color: secondaryColor }]}>
                            The first social network built exclusively for fitness enthusiasts.
                        </ThemedText>
                    </Animated.View>

                    <Animated.View entering={FadeInUp.duration(800).delay(600)} style={styles.statBox}>
                        <View style={styles.avatarPile}>
                            <LinearGradient
                                colors={['#FF6B6B', '#EE5253']}
                                style={[styles.pileAvatar, { borderColor: cardBg }]}
                            >
                                <ThemedText style={styles.avatarInitial}>A</ThemedText>
                            </LinearGradient>
                            <LinearGradient
                                colors={['#4834D4', '#686DE0']}
                                style={[styles.pileAvatar, { marginLeft: -12, borderColor: cardBg }]}
                            >
                                <ThemedText style={styles.avatarInitial}>M</ThemedText>
                            </LinearGradient>
                            <LinearGradient
                                colors={['#20BF6B', '#0FB9B1']}
                                style={[styles.pileAvatar, { marginLeft: -12, borderColor: cardBg }]}
                            >
                                <ThemedText style={styles.avatarInitial}>K</ThemedText>
                            </LinearGradient>
                        </View>
                        <ThemedText style={[styles.statText, { color: textColor }]}>+420k Members</ThemedText>
                    </Animated.View>
                </View>

                {/* Action Area */}
                <Animated.View entering={FadeInUp.duration(800).delay(800)} style={styles.footer}>
                    <TouchableOpacity
                        style={[styles.primaryBtn, { backgroundColor: isDark ? '#FFFFFF' : '#000000' }]}
                        activeOpacity={0.8}
                        onPress={() => router.push({ pathname: '/(auth)/login', params: { mode: 'signup' } })}
                    >
                        <ThemedText style={[styles.primaryBtnText, { color: isDark ? '#000000' : '#FFFFFF' }]}>
                            GET STARTED
                        </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.secondaryBtn, { borderColor, backgroundColor: isDark ? '#121212' : '#FAFAFA' }]}
                        activeOpacity={0.8}
                        onPress={() => router.push({ pathname: '/(auth)/login', params: { mode: 'login' } })}
                    >
                        <ThemedText style={[styles.secondaryBtnText, { color: textColor }]}>
                            I ALREADY HAVE AN ACCOUNT
                        </ThemedText>
                    </TouchableOpacity>

                    <ThemedText style={[styles.disclaimerText, { color: secondaryColor }]}>
                        By continuing you agree to our Terms of Service & Privacy Policy
                    </ThemedText>
                </Animated.View>
            </View>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    main: {
        flex: 1,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    header: {
        alignItems: 'center',
    },
    content: {
        alignItems: 'center',
        width: '100%',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 100,
        marginBottom: 20,
    },
    liveDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#34C759',
    },
    badgeText: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    headline: {
        fontSize: 44,
        fontWeight: '900',
        lineHeight: 46,
        letterSpacing: -1.5,
        textAlign: 'center',
        marginBottom: 16,
    },
    subhead: {
        fontSize: 16,
        lineHeight: 24,
        fontWeight: '400',
        textAlign: 'center',
        opacity: 0.85,
        marginBottom: 24,
        maxWidth: 320,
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
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '800',
    },
    statText: {
        fontWeight: '700',
        fontSize: 14,
    },
    footer: {
        width: '100%',
        alignItems: 'center',
        gap: 10,
    },
    primaryBtn: {
        width: '100%',
        height: 54,
        borderRadius: 27,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtnText: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    secondaryBtn: {
        width: '100%',
        height: 52,
        borderRadius: 26,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryBtnText: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    disclaimerText: {
        fontSize: 11,
        opacity: 0.6,
        textAlign: 'center',
        marginTop: 6,
    },
});
