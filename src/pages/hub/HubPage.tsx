import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInLeft, SlideOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HubTile } from './_widgets/HubTile';
import { useHubPage } from './useHubPage';

export function HubPage() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const { hasGyms, gymCount, loading } = useHubPage();

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
    };

    const handleClose = () => {
        triggerHaptic();
        router.back();
    };

    const handleNavigate = (route: string) => {
        triggerHaptic();
        router.back();
        setTimeout(() => {
            router.push(route as any);
        }, 80);
    };

    const sidebarWidth = isDesktop
        ? 380
        : Math.min(width - insets.left - insets.right - 20, 340);

    return (
        <View style={styles.overlay}>
            {/* Backdrop click to dismiss */}
            <Animated.View
                entering={FadeIn.duration(200)}
                exiting={FadeOut.duration(150)}
                style={StyleSheet.absoluteFill}
            >
                <Pressable style={styles.backdrop} onPress={handleClose} />
            </Animated.View>

            {/* Floating Sidebar Drawer */}
            <Animated.View
                entering={SlideInLeft.springify().damping(18).stiffness(140)}
                exiting={SlideOutLeft.duration(200)}
                style={[
                    styles.floatingSidebar,
                    {
                        backgroundColor: cardColor,
                        borderColor,
                        width: sidebarWidth,
                        top: insets.top + (isDesktop ? 20 : 10),
                        bottom: insets.bottom + (isDesktop ? 20 : 10),
                        left: insets.left + (isDesktop ? 24 : 10),
                    }
                ]}
            >
                {/* Floating Sidebar Header */}
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <View style={styles.headerTitleRow}>
                        <View style={[styles.headerIconBadge, { backgroundColor: cardColor === '#121212' ? '#1E1E1E' : '#F2F4F7' }]}>
                            <IconSymbol name="square.grid.2x2.fill" size={20} color={primaryColor} />
                        </View>
                        <View style={styles.headerTextGroup}>
                            <View style={styles.titleWithBadge}>
                                <ThemedText style={[styles.headerTitle, { color: textColor }]}>Creator Hub</ThemedText>
                                <View style={styles.proPill}>
                                    <ThemedText style={styles.proPillText}>PRO</ThemedText>
                                </View>
                            </View>
                            <ThemedText style={[styles.headerSubtitle, { color: secondaryText }]}>
                                Tools & services for creators
                            </ThemedText>
                        </View>
                    </View>

                    <TouchableOpacity
                        onPress={handleClose}
                        style={[styles.closeButton, { backgroundColor: cardColor === '#121212' ? '#1E1E1E' : '#F2F4F7' }]}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel="Close Creator Hub"
                        accessibilityRole="button"
                    >
                        <IconSymbol name="xmark" size={18} color={secondaryText} />
                    </TouchableOpacity>
                </View>

                {/* Sidebar Scrollable Body */}
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Section: Facilities & Business */}
                    <View style={styles.section}>
                        <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                            FACILITIES & BUSINESS
                        </ThemedText>

                        {loading ? (
                            <View style={[styles.loadingCard, { borderColor, backgroundColor: cardColor }]}>
                                <ActivityIndicator size="small" color={primaryColor} />
                                <ThemedText style={{ color: secondaryText, fontSize: 13 }}>
                                    Checking business status...
                                </ThemedText>
                            </View>
                        ) : (
                            <HubTile
                                icon="building.2.fill"
                                title={hasGyms ? "Manage Gym Profiles" : "List Your Gym"}
                                subtitle={hasGyms ? `You manage ${gymCount} facility profile${gymCount === 1 ? '' : 's'}` : "Create a page for your gym facility"}
                                badge={hasGyms ? `${gymCount} Active` : 'Grow'}
                                badgeColor={hasGyms ? '#10B981' : '#2563EB'}
                                iconColor="#2563EB"
                                iconBg="rgba(37, 99, 235, 0.1)"
                                onPress={() => handleNavigate(hasGyms ? '/my-gyms' : '/business/landing')}
                            />
                        )}

                        <HubTile
                            icon="checkmark.seal.fill"
                            title="Trainer Verification"
                            subtitle="Verify your credentials & publish coaching routines"
                            badge="VERIFY"
                            badgeColor="#8B5CF6"
                            iconColor="#8B5CF6"
                            iconBg="rgba(139, 92, 246, 0.1)"
                            onPress={() => handleNavigate('/business/trainer-landing')}
                        />
                    </View>

                    {/* Section: Fitness & Programs */}
                    <View style={styles.section}>
                        <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                            PROGRAMS & WORKOUTS
                        </ThemedText>

                        <HubTile
                            icon="dumbbell.fill"
                            title="Workout & Routine Builder"
                            subtitle="Log sessions and design workout templates"
                            badge="BUILDER"
                            badgeColor="#F59E0B"
                            iconColor="#F59E0B"
                            iconBg="rgba(245, 158, 11, 0.1)"
                            onPress={() => handleNavigate('/log-workout')}
                        />

                        <HubTile
                            icon="trophy.fill"
                            title="Arena Competitions"
                            subtitle="Challenges, leaderboards & community meets"
                            badge="COMPETE"
                            badgeColor="#EF4444"
                            iconColor="#EF4444"
                            iconBg="rgba(239, 68, 68, 0.1)"
                            onPress={() => handleNavigate('/(tabs)/arena')}
                        />

                        <HubTile
                            icon="book.fill"
                            title="Learn & Guides"
                            subtitle="Exercise catalog, tips & fitness wiki"
                            badge="WIKI"
                            badgeColor="#06B6D4"
                            iconColor="#06B6D4"
                            iconBg="rgba(6, 182, 212, 0.1)"
                            onPress={() => handleNavigate('/(tabs)/my-fitness')}
                        />
                    </View>

                    {/* Section: Commerce & Creator Tools */}
                    <View style={styles.section}>
                        <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                            SERVICES & COMMERCE
                        </ThemedText>

                        <HubTile
                            icon="bag.fill"
                            title="Marketplace"
                            subtitle="Sell merchandise, programs & fitness gear"
                            badge="SOON"
                            badgeColor="#EC4899"
                            iconColor="#EC4899"
                            iconBg="rgba(236, 72, 153, 0.1)"
                            onPress={() => {
                                Alert.alert('Marketplace', 'GymSocial Creator Marketplace is coming soon! You will be able to sell merchandise, routines, and products directly.');
                            }}
                        />
                    </View>

                    {/* Section: Quick Shortcuts */}
                    <View style={styles.section}>
                        <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                            QUICK SHORTCUTS
                        </ThemedText>

                        <HubTile
                            icon="plus.circle.fill"
                            title="Create Post / Story"
                            subtitle="Share updates with your fitness community"
                            onPress={() => handleNavigate('/(tabs)/post')}
                        />

                        <HubTile
                            icon="gearshape"
                            title="Settings & Privacy"
                            subtitle="Account preferences, notifications and security"
                            onPress={() => handleNavigate('/settings')}
                        />
                    </View>

                    {/* Footer Branding Banner */}
                    <View style={[styles.footerBanner, { borderColor }]}>
                        <IconSymbol name="sparkles" size={16} color={primaryColor} />
                        <ThemedText style={[styles.footerText, { color: secondaryText }]}>
                            GymSocial Creator Network
                        </ThemedText>
                    </View>
                </ScrollView>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 9999,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
    },
    floatingSidebar: {
        position: 'absolute',
        borderRadius: 22,
        borderWidth: 1,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
        elevation: 20,
        zIndex: 10000,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    headerIconBadge: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTextGroup: {
        flex: 1,
    },
    titleWithBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: 0.2,
    },
    proPill: {
        backgroundColor: '#F59E0B',
        paddingHorizontal: 5,
        paddingVertical: 1.5,
        borderRadius: 5,
    },
    proPillText: {
        color: '#000000',
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    headerSubtitle: {
        fontSize: 11,
        marginTop: 1,
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 24,
        gap: 16,
    },
    section: {
        gap: 8,
    },
    sectionHeading: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
        paddingHorizontal: 4,
        marginBottom: 2,
    },
    loadingCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 14,
        borderRadius: 14,
        borderWidth: 1,
        gap: 10,
        opacity: 0.7,
    },
    footerBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        marginTop: 6,
        borderTopWidth: 1,
    },
    footerText: {
        fontSize: 11,
        fontWeight: '600',
    },
});

