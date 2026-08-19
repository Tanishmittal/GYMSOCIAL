import { IconSymbol } from '@/elements/icon-symbol';
import { useAuth } from '@/services/auth-context';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANDING_THEME } from './constants';

export function Header({ onLoginClick }: { onLoginClick?: (mode?: 'login' | 'signup') => void }) {
    const router = useRouter();
    const { user } = useAuth();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const isDesktop = width >= 768;

    const isAuthenticated = !!user;

    const contentContainerStyle = {
        paddingTop: insets.top + 20,
    };

    return (
        <Animated.View
            entering={FadeInDown.duration(800).delay(100)}
            style={[styles.container, contentContainerStyle]}
        >
            <View style={[styles.content, { maxWidth: isDesktop ? 1200 : '100%' }]}>
                {/* Logo */}
                <TouchableOpacity style={styles.logoContainer} onPress={() => router.push('/')}>
                    <View style={styles.logoIcon}>
                        <IconSymbol name="dumbbell.fill" size={20} color="#FFF" />
                    </View>
                    <Text style={styles.logoText}>GymSocial</Text>
                </TouchableOpacity>

                {/* Desktop Nav */}
                {isDesktop && (
                    <View style={styles.navLinks}>
                        <TouchableOpacity><Text style={styles.navLink}>Features</Text></TouchableOpacity>
                        <TouchableOpacity><Text style={styles.navLink}>Community</Text></TouchableOpacity>
                        <TouchableOpacity><Text style={styles.navLink}>Gyms</Text></TouchableOpacity>
                    </View>
                )}

                {/* Auth Widgets */}
                <View style={styles.authContainer}>
                    {isAuthenticated ? (
                        <TouchableOpacity
                            style={styles.profileBtn}
                            onPress={() => router.push('/(tabs)/home' as any)}
                        >
                            <View style={styles.avatarPlaceholder} />
                            {isDesktop && <Text style={styles.profileName}>Hi, Alex</Text>}
                        </TouchableOpacity>
                    ) : (
                        <>
                            <TouchableOpacity onPress={() => onLoginClick ? onLoginClick('login') : router.push('/(auth)/login')}>
                                <Text style={styles.loginText}>Log In</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.ctaButton}
                                onPress={() => onLoginClick ? onLoginClick('signup') : router.push('/(auth)/onboarding')}
                            >
                                <Text style={styles.ctaText}>Get Started</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 24,
        paddingBottom: 20,
        backgroundColor: 'rgba(255,255,255,0.85)', // Light glass
        borderBottomWidth: 1,
        borderBottomColor: LANDING_THEME.colors.border,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        ...Platform.select({
            web: {
                backdropFilter: 'blur(20px)',
            },
            default: {}
        }),
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        alignSelf: 'center',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    logoIcon: {
        width: 32,
        height: 32,
        backgroundColor: LANDING_THEME.colors.accent,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        color: LANDING_THEME.colors.text,
        fontWeight: '900',
        fontSize: 20,
        letterSpacing: -0.5,
    },
    navLinks: {
        flexDirection: 'row',
        gap: 32,
    },
    navLink: {
        color: LANDING_THEME.colors.text,
        fontSize: 15,
        fontWeight: '500',
    },
    authContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    loginText: {
        color: LANDING_THEME.colors.text,
        fontWeight: '600',
        fontSize: 14,
    },
    ctaButton: {
        backgroundColor: LANDING_THEME.colors.text, // Black button on light theme
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 100,
    },
    ctaText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    profileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: LANDING_THEME.colors.surface,
        padding: 6,
        paddingRight: 16,
        borderRadius: 100,
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: LANDING_THEME.colors.accent,
    },
    profileName: {
        fontWeight: '600',
        fontSize: 14,
        color: LANDING_THEME.colors.text,
    },
});
