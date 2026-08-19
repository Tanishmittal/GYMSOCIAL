import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { FloatingCard } from './_widgets/FloatingCard';

export function BusinessLandingPage() {
    const router = useRouter();
    const { width, height } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // Float animations
    const floatAnim1 = useRef(new Animated.Value(0)).current;
    const floatAnim2 = useRef(new Animated.Value(0)).current;
    const floatAnim3 = useRef(new Animated.Value(0)).current;

    const footerOpacity = useRef(new Animated.Value(1)).current;
    const [cardY, setCardY] = React.useState(0);

    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const screenHeight = height;
        const isCardVisible = (offsetY + screenHeight) > (cardY + 100);

        Animated.timing(footerOpacity, {
            toValue: isCardVisible ? 0 : 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    };

    useEffect(() => {
        const createFloat = (val: Animated.Value, delay: number) => {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(val, {
                        toValue: 1,
                        duration: 2500,
                        delay,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                    Animated.timing(val, {
                        toValue: 0,
                        duration: 2500,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        };

        createFloat(floatAnim1, 0);
        createFloat(floatAnim2, 800);
        createFloat(floatAnim3, 1600);
    }, []);


    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
            >
                {/* Header Back Button */}
                <TouchableOpacity
                    style={[styles.backButton, { backgroundColor: cardColor }]}
                    onPress={() => router.back()}
                >
                    <IconSymbol name="chevron.left" size={24} color={primaryColor} />
                </TouchableOpacity>

                {/* Hero Section with Grid */}
                <View style={[styles.heroContainer, { minHeight: isDesktop ? 600 : 500 }]}>
                    {/* Background Grid */}
                    <View style={styles.gridOverlay}>
                        {[...Array(10)].map((_, i) => (
                            <View key={`v-${i}`} style={[styles.gridLineV, { left: `${i * 12.5}%`, opacity: 0.05 }]} />
                        ))}
                        {[...Array(15)].map((_, i) => (
                            <View key={`h-${i}`} style={[styles.gridLineH, { top: `${i * 10}%`, opacity: 0.05 }]} />
                        ))}
                    </View>

                    {/* Text Content */}
                    <View style={[styles.heroTextContainer, isDesktop && styles.heroTextDesktop]}>
                        <View style={[styles.heroBadge, { backgroundColor: primaryColor + '15' }]}>
                            <ThemedText style={[styles.heroBadgeText, { color: primaryColor }]}>GYMSOCIAL BUSINESS</ThemedText>
                        </View>
                        <ThemedText type="title" style={styles.heroTitle}>Grow your Tribe.</ThemedText>
                        <ThemedText style={[styles.heroSubtitle, { color: secondaryText }]}>
                            List your gym, engage your members, and track your business growth in one place.
                        </ThemedText>
                    </View>

                    {/* Visual Illustration */}
                    <View style={styles.illustrationContainer}>
                        {/* Shadow/Glow */}
                        <View style={[styles.glow, { backgroundColor: primaryColor, opacity: 0.1 }]} />

                        {/* Phone Frame */}
                        <View style={[styles.phoneFrame, { borderColor: '#1A1C1E', backgroundColor: '#F8F9FB' }]}>
                            <View style={styles.phoneNotch} />
                            {/* Inner UI Mock */}
                            <View style={styles.phoneContent}>
                                <View style={[styles.mockHeader, { backgroundColor: primaryColor }]} />
                                <View style={styles.mockItem} />
                                <View style={styles.mockItem} />
                                <View style={[styles.mockItem, { width: '40%' }]} />
                                <View style={[styles.mockCard, { backgroundColor: primaryColor + '10' }]} />
                                <View style={styles.mockActions}>
                                    <View style={styles.mockCircle} />
                                    <View style={styles.mockCircle} />
                                    <View style={styles.mockCircle} />
                                </View>
                            </View>
                        </View>

                        {/* Floating Cards */}
                        <FloatingCard
                            title="Gym Scanning"
                            subtitle="98.5% Accuracy"
                            icon="qrcode"
                            color="#10B981"
                            style={{ top: '15%', left: '-20%' }}
                            anim={floatAnim1}
                        />
                        <FloatingCard
                            title="Active Members"
                            subtitle="1,240 Healthy"
                            icon="person.2.fill"
                            color="#06B6D4"
                            style={{ top: '45%', right: '-25%' }}
                            anim={floatAnim2}
                        />
                        <FloatingCard
                            title="Daily Revenue"
                            subtitle="+$842.10 today"
                            icon="chart.bar.fill"
                            color="#F59E0B"
                            style={{ bottom: '15%', left: '-15%' }}
                            anim={floatAnim3}
                        />
                    </View>
                </View>

                {/* Features Section */}
                <View style={styles.mainContent}>
                    <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>Built for High Performance</ThemedText>

                    <View style={styles.featuresGrid}>
                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#FFEDD5' }]}>
                                <IconSymbol name="calendar" size={24} color="#F97316" />
                            </View>
                            <ThemedText type="defaultSemiBold">Smart Booking</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Automated waitlists and easy cancellations.</ThemedText>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#DBEAFE' }]}>
                                <IconSymbol name="person.3.fill" size={24} color="#3B82F6" />
                            </View>
                            <ThemedText type="defaultSemiBold">Member Feed</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Build a community that stays together.</ThemedText>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#CFFAFE' }]}>
                                <IconSymbol name="bolt.fill" size={24} color="#0891B2" />
                            </View>
                            <ThemedText type="defaultSemiBold">Live Analytics</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Real-time data on gym usage and growth.</ThemedText>
                        </View>
                    </View>

                    {/* Pricing Simple */}
                    <View
                        style={[styles.pricingCard, { backgroundColor: '#111827' }]}
                        onLayout={(e) => setCardY(e.nativeEvent.layout.y)}
                    >
                        <ThemedText style={{ color: '#9CA3AF', marginBottom: 8 }}>PARTNER PROGRAM</ThemedText>
                        <ThemedText style={{ color: '#FFF', fontSize: 24, fontWeight: 'bold' }}>Start for Free</ThemedText>
                        <ThemedText style={{ color: '#D1D5DB', marginTop: 12, lineHeight: 22 }}>
                            Join 500+ gyms using GymSocial to revolutionize their member experience. No credit card required.
                        </ThemedText>
                        <TouchableOpacity
                            style={[styles.pricingCta, { backgroundColor: primaryColor }]}
                            onPress={() => router.push('/create-gym')}
                        >
                            <ThemedText style={styles.pricingCtaText}>Join the Platform</ThemedText>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Bottom Floating CTA */}
            <Animated.View style={[styles.bottomBar, { opacity: footerOpacity, pointerEvents: (footerOpacity as any) === 0 ? 'none' : 'auto' } as any]}>
                <TouchableOpacity
                    style={[styles.footerCta, { backgroundColor: primaryColor }]}
                    onPress={() => router.push('/create-gym')}
                >
                    <ThemedText style={styles.footerCtaText}>Go Business</ThemedText>
                    <IconSymbol name="arrow.right" size={20} color="#FFF" />
                </TouchableOpacity>
            </Animated.View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        backgroundColor: '#FFFFFF',
    },
    backButton: {
        position: 'absolute',
        top: 40,
        left: 20,
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    heroContainer: {
        paddingTop: 100,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    gridOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#FFFFFF',
    },
    gridLineV: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
        backgroundColor: '#000',
    },
    gridLineH: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: '#000',
    },
    heroTextContainer: {
        alignItems: 'center',
        marginBottom: 40,
        zIndex: 10,
    },
    heroTextDesktop: {
        maxWidth: 600,
    },
    heroBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        marginBottom: 20,
    },
    heroBadgeText: {
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    heroTitle: {
        fontSize: 48,
        fontWeight: '900',
        textAlign: 'center',
        lineHeight: 52,
        marginBottom: 16,
    },
    heroSubtitle: {
        fontSize: 18,
        textAlign: 'center',
        lineHeight: 28,
        paddingHorizontal: 10,
    },
    illustrationContainer: {
        width: 240,
        height: 480,
        marginBottom: 60,
        alignItems: 'center',
    },
    glow: {
        position: 'absolute',
        width: 300,
        height: 300,
        borderRadius: 150,
        top: 50,
        zIndex: 0,
    },
    phoneFrame: {
        width: '100%',
        height: '100%',
        borderRadius: 40,
        borderWidth: 8,
        overflow: 'hidden',
        zIndex: 5,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 30,
        elevation: 10,
    },
    phoneNotch: {
        width: '40%',
        height: 25,
        backgroundColor: '#1A1C1E',
        alignSelf: 'center',
        borderBottomLeftRadius: 15,
        borderBottomRightRadius: 15,
    },
    phoneContent: {
        flex: 1,
        padding: 16,
        paddingTop: 24,
        gap: 12,
    },
    mockHeader: {
        height: 30,
        borderRadius: 8,
        marginBottom: 10,
    },
    mockItem: {
        height: 10,
        backgroundColor: '#E5E7EB',
        borderRadius: 5,
        width: '80%',
    },
    mockCard: {
        height: 120,
        borderRadius: 16,
        marginTop: 10,
    },
    mockActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 10,
    },
    mockCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#E5E7EB',
    },
    mainContent: {
        paddingHorizontal: 24,
    },
    sectionTitle: {
        fontSize: 22,
        marginBottom: 32,
        textAlign: 'center',
    },
    featuresGrid: {
        gap: 24,
        marginBottom: 48,
    },
    featureItem: {
        gap: 12,
    },
    iconBox: {
        width: 50,
        height: 50,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    featureDesc: {
        fontSize: 14,
        lineHeight: 20,
    },
    pricingCard: {
        padding: 32,
        borderRadius: 32,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    pricingCta: {
        marginTop: 32,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pricingCtaText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 30,
        left: 24,
        right: 24,
        zIndex: 100,
    },
    footerCta: {
        height: 64,
        borderRadius: 32,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 12,
    },
    footerCtaText: {
        color: '#FFF',
        fontSize: 20,
        fontWeight: 'bold',
    },
});
