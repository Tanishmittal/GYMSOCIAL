import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ScreenHeader } from '@/widgets/headers';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function BusinessLandingPage() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
    };

    const handleCreateGym = () => {
        triggerHaptic();
        router.push('/create-gym');
    };

    const handleManageGyms = () => {
        triggerHaptic();
        router.push('/my-gyms');
    };

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={[styles.container, { backgroundColor }]}>
                {/* Standard GymSocial Screen Header */}
                <ScreenHeader
                    title="Business & Facilities"
                    leftAction="back"
                    rightActions={[
                        {
                            label: 'My Gyms',
                            onPress: handleManageGyms,
                        }
                    ]}
                />

                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: insets.bottom + 40 },
                        isDesktop && styles.scrollContentDesktop
                    ]}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Hero Title Section */}
                    <View style={styles.heroSection}>
                        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                            <ThemedText style={[styles.badgeText, { color: primaryColor }]}>GYMSOCIAL BUSINESS</ThemedText>
                        </View>
                        <ThemedText style={[styles.heroTitle, { color: textColor }]}>
                            List your gym
                        </ThemedText>
                        <ThemedText style={[styles.heroSubtitle, { color: secondaryText }]}>
                            Help people discover your gym and compare plans.
                        </ThemedText>
                    </View>

                    {/* Features List */}
                    <View style={styles.featuresSection}>
                        <View style={[styles.featureCard, { backgroundColor: cardColor, borderColor }]}>
                            <View style={[styles.iconContainer, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="building.2.fill" size={22} color={primaryColor} />
                            </View>
                            <View style={styles.featureTextGroup}>
                                <ThemedText style={[styles.featureTitle, { color: textColor }]}>
                                    Gym profile
                                </ThemedText>
                                <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>
                                    Share your address, opening hours, photos and amenities.
                                </ThemedText>
                            </View>
                        </View>

                        <View style={[styles.featureCard, { backgroundColor: cardColor, borderColor }]}>
                            <View style={[styles.iconContainer, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="creditcard.fill" size={22} color={primaryColor} />
                            </View>
                            <View style={styles.featureTextGroup}>
                                <ThemedText style={[styles.featureTitle, { color: textColor }]}>
                                    Plans and enquiries
                                </ThemedText>
                                <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>
                                    List prices and benefits for day passes and monthly plans. Answer enquiries in chat.
                                </ThemedText>
                            </View>
                        </View>

                        <View style={[styles.featureCard, { backgroundColor: cardColor, borderColor }]}>
                            <View style={[styles.iconContainer, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="checkmark.seal.fill" size={22} color={primaryColor} />
                            </View>
                            <View style={styles.featureTextGroup}>
                                <ThemedText style={[styles.featureTitle, { color: textColor }]}>
                                    Gym staff roster
                                </ThemedText>
                                <ThemedText style={[styles.featureDesc, { color: secondaryText }]}>
                                    List your staff and their roles, and link their GymSocial profiles.
                                </ThemedText>
                            </View>
                        </View>
                    </View>

                    {/* Partner Program Card */}
                    <View style={[styles.partnerCard, { backgroundColor: cardColor, borderColor }]}>
                        <ThemedText style={[styles.partnerOverline, { color: secondaryText }]}>GETTING STARTED</ThemedText>
                        <ThemedText style={[styles.partnerTitle, { color: textColor }]}>Create your listing</ThemedText>
                        <ThemedText style={[styles.partnerDesc, { color: secondaryText }]}>
                            Start with your gym name and address. Add photos, plans and staff now or come back to your draft later.
                        </ThemedText>

                        {/* Primary Button */}
                        <TouchableOpacity
                            style={[styles.primaryButton, { backgroundColor: primaryColor }]}
                            onPress={handleCreateGym}
                            activeOpacity={0.85}
                        >
                            <ThemedText style={[styles.primaryButtonText, { color: backgroundColor }]}>
                                Register your gym
                            </ThemedText>
                            <IconSymbol name="arrow.right" size={16} color={backgroundColor} />
                        </TouchableOpacity>

                        {/* Secondary Link */}
                        <TouchableOpacity
                            style={styles.manageLink}
                            onPress={handleManageGyms}
                        >
                            <ThemedText style={[styles.manageLinkText, { color: secondaryText }]}>
                                Already have a gym? <ThemedText style={{ color: primaryColor, fontWeight: '700' }}>Manage Profiles →</ThemedText>
                            </ThemedText>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        gap: 20,
    },
    scrollContentDesktop: {
        maxWidth: 640,
        alignSelf: 'center',
        width: '100%',
    },
    heroSection: {
        alignItems: 'center',
        textAlign: 'center',
        gap: 10,
        paddingHorizontal: 8,
    },
    badge: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 14,
    },
    badgeText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: '900',
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    heroSubtitle: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        maxWidth: 460,
    },
    featuresSection: {
        gap: 12,
    },
    featureCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        gap: 14,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    featureTextGroup: {
        flex: 1,
        gap: 4,
    },
    featureTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    featureDesc: {
        fontSize: 13,
        lineHeight: 18,
    },
    partnerCard: {
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        gap: 12,
    },
    partnerOverline: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.8,
    },
    partnerTitle: {
        fontSize: 22,
        fontWeight: '900',
    },
    partnerDesc: {
        fontSize: 13.5,
        lineHeight: 20,
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 14,
        gap: 8,
        marginTop: 6,
    },
    primaryButtonText: {
        fontSize: 15,
        fontWeight: '700',
    },
    manageLink: {
        alignItems: 'center',
        paddingVertical: 6,
    },
    manageLinkText: {
        fontSize: 13,
    },
});
