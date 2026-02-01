import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import {
    Image,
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
