import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { FloatingCard } from './_widgets/FloatingCard';

export function TrainerLandingPage() {
    const router = useRouter();
    const { width, height } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const secondaryText = useThemeColor({}, 'secondary');

    // Float animations
    const [floatAnim1] = useState(() => new Animated.Value(0));
    const [floatAnim2] = useState(() => new Animated.Value(0));
    const [floatAnim3] = useState(() => new Animated.Value(0));

    const [footerOpacity] = useState(() => new Animated.Value(1));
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
            return Animated.loop(
                Animated.sequence([
                    Animated.timing(val, {
                        toValue: 1,
                        duration: 3000,
                        delay,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                    Animated.timing(val, {
                        toValue: 0,
                        duration: 3000,
                        easing: Easing.inOut(Easing.sin),
                        useNativeDriver: true,
                    }),
                ])
            );
        };

        const animations = [createFloat(floatAnim1, 0), createFloat(floatAnim2, 1000), createFloat(floatAnim3, 2000)];
        animations.forEach(animation => animation.start());
        return () => animations.forEach(animation => animation.stop());
    }, [floatAnim1, floatAnim2, floatAnim3]);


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
                <View style={[styles.heroContainer, { minHeight: isDesktop ? 650 : 550 }]}>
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
                        <View style={[styles.heroBadge, { backgroundColor: '#E0F2FE' }]}>
                            <ThemedText style={[styles.heroBadgeText, { color: '#0EA5E9' }]}>PROFESSIONAL VERIFICATION</ThemedText>
                        </View>
                        <ThemedText type="title" style={styles.heroTitle}>Level Up your{'\n'}Career.</ThemedText>
                        <ThemedText style={[styles.heroSubtitle, { color: secondaryText }]}>
                            Get verified, attract high-value clients, and manage your training business with professional tools.
                        </ThemedText>
                    </View>

                    {/* Visual Illustration */}
                    <View style={styles.illustrationContainer}>
                        {/* Shadow/Glow */}
                        <View style={[styles.glow, { backgroundColor: '#0EA5E9', opacity: 0.1 }]} />

                        {/* Phone Frame */}
                        <View style={[styles.phoneFrame, { borderColor: '#1A1C1E', backgroundColor: '#F8F9FB' }]}>
                            <View style={styles.phoneNotch} />
                            {/* Inner UI Mock - Trainer Profile */}
                            <View style={styles.phoneContent}>
                                <View style={[styles.mockAvatar, { backgroundColor: '#E5E7EB' }]} />
                                <View style={[styles.mockItem, { alignSelf: 'center', width: '60%' }]} />
                                <View style={[styles.mockBadge, { alignSelf: 'center' }]}>
                                    <IconSymbol name="checkmark.seal.fill" size={14} color="#0EA5E9" />
                                    <View style={[styles.mockItem, { width: 40, height: 6, backgroundColor: '#0EA5E9' }]} />
                                </View>
                                <View style={styles.mockStatsRow}>
                                    <View style={styles.mockStatItem} />
                                    <View style={styles.mockStatItem} />
                                    <View style={styles.mockStatItem} />
                                </View>
                                <View style={[styles.mockCard, { height: 80, backgroundColor: '#0EA5E910' }]} />
                                <View style={[styles.mockCard, { height: 120, backgroundColor: '#E5E7EB' }]} />
                            </View>
                        </View>

                        {/* Floating Cards */}
                        <FloatingCard
                            title="NASM Certified"
                            subtitle="Verification Active"
                            icon="checkmark.seal.fill"
                            color="#0EA5E9"
                            style={{ top: '10%', left: '-25%' }}
                            anim={floatAnim1}
                        />
                        <FloatingCard
                            title="Client Progress"
                            subtitle="+14% Muscle Mass"
                            icon="chart.line.uptrend.xyaxis"
                            color="#10B981"
                            style={{ top: '40%', right: '-30%' }}
                            anim={floatAnim2}
                        />
                        <FloatingCard
                            title="New Message"
                            subtitle="John: Booking confirmed"
                            icon="bubble.left.fill"
                            color="#06B6D4"
                            style={{ bottom: '15%', left: '-10%' }}
                            anim={floatAnim3}
                        />
                    </View>
                </View>

                {/* Benefits Section */}
                <View style={styles.mainContent}>
                    <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>The Professional Edge</ThemedText>

                    <View style={styles.featuresGrid}>
                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#F0F9FF' }]}>
                                <IconSymbol name="checkmark.seal" size={24} color="#0EA5E9" />
                            </View>
                            <ThemedText type="defaultSemiBold">Verified Status</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Stand out with a blue checkmark and verified credentials.</ThemedText>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#CFFAFE' }]}>
                                <IconSymbol name="person.fill.viewfinder" size={24} color="#0891B2" />
                            </View>
                            <ThemedText type="defaultSemiBold">Client Leads</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Get discovered by members looking for your specific expertise.</ThemedText>
                        </View>

                        <View style={styles.featureItem}>
                            <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                                <IconSymbol name="chart.bar.fill" size={24} color="#10B981" />
                            </View>
                            <ThemedText type="defaultSemiBold">Business Insights</ThemedText>
                            <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>Track your revenue, client retention, and booking patterns.</ThemedText>
                        </View>
                    </View>

                    {/* Verification Callout */}
                    <View
                        style={[styles.pricingCard, { backgroundColor: '#111827' }]}
                        onLayout={(e) => setCardY(e.nativeEvent.layout.y)}
                    >
                        <ThemedText style={{ color: '#0EA5E9', marginBottom: 8, fontWeight: 'bold' }}>GET VERIFIED</ThemedText>
                        <ThemedText style={{ color: '#FFF', fontSize: 24, fontWeight: 'bold' }}>Verify your Credentials</ThemedText>
                        <ThemedText style={{ color: '#D1D5DB', marginTop: 12, lineHeight: 22 }}>
                            Standard verification is free. We&apos;ll review your certifications and background to ensure the highest community standards.
                        </ThemedText>
                        <TouchableOpacity
                            style={[styles.pricingCta, { backgroundColor: '#0EA5E9' }]}
                            onPress={() => { /* Start Verification Flow */ }}
                        >
                            <ThemedText style={styles.pricingCtaText}>Start Verification</ThemedText>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 120 }} />
            </ScrollView>

            {/* Bottom Floating CTA */}
            <Animated.View style={[styles.bottomBar, { opacity: footerOpacity, pointerEvents: (footerOpacity as any) === 0 ? 'none' : 'auto' } as any]}>
                <TouchableOpacity
                    style={[styles.footerCta, { backgroundColor: '#0EA5E9' }]}
                    onPress={() => { /* Start Verification Flow */ }}
                >
                    <ThemedText style={styles.footerCtaText}>Get Verified</ThemedText>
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
        ...StyleSheet.absoluteFill,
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
    mockAvatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        alignSelf: 'center',
        marginBottom: 8,
    },
    mockBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#F0F9FF',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    mockItem: {
        height: 10,
        backgroundColor: '#E5E7EB',
        borderRadius: 5,
        width: '80%',
    },
    mockStatsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 8,
    },
    mockStatItem: {
        width: '30%',
        height: 30,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
    },
    mockCard: {
        borderRadius: 16,
        marginTop: 10,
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
