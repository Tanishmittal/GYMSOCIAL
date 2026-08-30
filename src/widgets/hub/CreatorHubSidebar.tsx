import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useHubPage } from '@/pages/hub/useHubPage';
import { useAuth } from '@/services/auth-context';
import { useNavigation } from '@/ui-state/navigation-context';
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
import Animated, { FadeInDown, SlideInLeft, SlideOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function CreatorHubSidebar() {
    const { isHubOpen, setHubOpen } = useNavigation();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1024;
    const { user } = useAuth();

    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const backgroundColor = useThemeColor({}, 'background');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const { hasGyms, gymCount, loading } = useHubPage();

    if (!isHubOpen) return null;

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
    };

    const handleClose = () => {
        triggerHaptic();
        setHubOpen(false);
    };

    const handleNavigate = (route: string) => {
        triggerHaptic();
        setHubOpen(false);
        setTimeout(() => {
            router.push(route as any);
        }, 150);
    };

    const userMeta = user?.user_metadata;
    const displayName = userMeta?.full_name || userMeta?.name || userMeta?.username || user?.email?.split('@')[0] || 'Creator';
    const username = userMeta?.username ? `@${userMeta.username}` : '@athlete';
    const avatarUrl = userMeta?.avatar_url || userMeta?.avatar;

    const sidebarWidth = isDesktop ? 380 : Math.min(width * 0.80, 340);

    return (
        <Animated.View
            entering={SlideInLeft.springify().damping(18).stiffness(140)}
            exiting={SlideOutLeft.duration(200)}
            style={[
                styles.sidebarContainer,
                {
                    backgroundColor,
                    borderRightColor: borderColor,
                    width: sidebarWidth,
                    paddingTop: insets.top + 8,
                    paddingBottom: insets.bottom + 12,
                }
            ]}
        >
            {/* 1. Header Bar */}
            <View style={[styles.header, { borderBottomColor: borderColor }]}>
                <View style={styles.headerTitleRow}>
                    <ThemedText style={[styles.headerTitle, { color: textColor }]}>Creator Hub</ThemedText>
                    <View style={[styles.proBadge, { backgroundColor: badgeBg }]}>
                        <ThemedText style={[styles.proBadgeText, { color: primaryColor }]}>BUSINESS</ThemedText>
                    </View>
                </View>

                <TouchableOpacity
                    onPress={handleClose}
                    style={[styles.closeButton, { backgroundColor: cardColor, borderColor }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Close Creator Hub"
                    accessibilityRole="button"
                >
                    <IconSymbol name="xmark" size={16} color={textColor} />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* 2. Creator Profile Card */}
                <Animated.View entering={FadeInDown.delay(60).duration(280)} style={[styles.profileCard, { backgroundColor: cardColor, borderColor }]}>
                    <View style={styles.profileTopRow}>
                        <Avatar uri={avatarUrl} name={displayName} size={42} />
                        <View style={styles.profileDetails}>
                            <ThemedText style={[styles.profileName, { color: textColor }]} numberOfLines={1}>
                                {displayName}
                            </ThemedText>
                            <ThemedText style={[styles.profileHandle, { color: secondaryText }]} numberOfLines={1}>
                                {username}
                            </ThemedText>
                        </View>
                        <View style={[styles.creatorBadge, { backgroundColor: badgeBg }]}>
                            <IconSymbol name="checkmark.seal.fill" size={12} color={primaryColor} />
                            <ThemedText style={[styles.creatorBadgeText, { color: primaryColor }]}>CREATOR</ThemedText>
                        </View>
                    </View>

                    {/* Stats Metric Strip */}
                    <View style={[styles.metricStrip, { backgroundColor: badgeBg }]}>
                        <View style={styles.metricItem}>
                            <ThemedText style={[styles.metricVal, { color: textColor }]}>
                                {loading ? '...' : gymCount}
                            </ThemedText>
                            <ThemedText style={[styles.metricLabel, { color: secondaryText }]}>Gyms</ThemedText>
                        </View>
                        <View style={[styles.metricDivider, { backgroundColor: borderColor }]} />
                        <View style={styles.metricItem}>
                            <ThemedText style={[styles.metricVal, { color: textColor }]}>Verified</ThemedText>
                            <ThemedText style={[styles.metricLabel, { color: secondaryText }]}>Portal</ThemedText>
                        </View>
                        <View style={[styles.metricDivider, { backgroundColor: borderColor }]} />
                        <View style={styles.metricItem}>
                            <ThemedText style={[styles.metricVal, { color: textColor }]}>Pro</ThemedText>
                            <ThemedText style={[styles.metricLabel, { color: secondaryText }]}>Tier</ThemedText>
                        </View>
                    </View>
                </Animated.View>

                {/* 3. Section: Facility Management */}
                <Animated.View entering={FadeInDown.delay(120).duration(280)} style={styles.section}>
                    <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                        FACILITY & BUSINESS PORTAL
                    </ThemedText>

                    {loading ? (
                        <View style={[styles.card, { backgroundColor: cardColor, borderColor, justifyContent: 'center', alignItems: 'center', height: 110 }]}>
                            <ActivityIndicator size="small" color={primaryColor} />
                        </View>
                    ) : (
                        <Pressable
                            onPress={() => handleNavigate(hasGyms ? '/my-gyms' : '/business/landing')}
                            style={({ pressed }) => [
                                styles.card,
                                { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }
                            ]}
                        >
                            <View style={styles.cardHeaderRow}>
                                <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                                    <IconSymbol name="building.2.fill" size={20} color={primaryColor} />
                                </View>
                                <View style={[styles.statusPill, { backgroundColor: badgeBg }]}>
                                    <View style={[styles.liveDot, { backgroundColor: hasGyms ? '#10B981' : primaryColor }]} />
                                    <ThemedText style={[styles.statusPillText, { color: primaryColor }]}>
                                        {hasGyms ? `${gymCount} MANAGED` : 'REGISTER'}
                                    </ThemedText>
                                </View>
                            </View>

                            <ThemedText style={[styles.cardTitle, { color: textColor }]}>
                                {hasGyms ? 'Gym Facility Manager' : 'List Your Gym Facility'}
                            </ThemedText>
                            <ThemedText style={[styles.cardDesc, { color: secondaryText }]}>
                                {hasGyms
                                    ? 'Manage profiles, member check-ins, passes & staff.'
                                    : 'Create public gym profile, list passes & attract local members.'}
                            </ThemedText>

                            <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
                                <ThemedText style={[styles.cardActionText, { color: primaryColor }]}>
                                    {hasGyms ? 'Open Gym Manager' : 'Register Facility'}
                                </ThemedText>
                                <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                            </View>
                        </Pressable>
                    )}
                </Animated.View>

                {/* 4. Section: Coaching & Trainer Tools */}
                <Animated.View entering={FadeInDown.delay(180).duration(280)} style={styles.section}>
                    <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                        COACHING & CERTIFICATION
                    </ThemedText>

                    <Pressable
                        onPress={() => handleNavigate('/business/trainer-landing')}
                        style={({ pressed }) => [
                            styles.card,
                            { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }
                        ]}
                    >
                        <View style={styles.cardHeaderRow}>
                            <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="checkmark.seal.fill" size={20} color={primaryColor} />
                            </View>
                            <View style={[styles.statusPill, { backgroundColor: badgeBg }]}>
                                <ThemedText style={[styles.statusPillText, { color: primaryColor }]}>
                                    VERIFICATION
                                </ThemedText>
                            </View>
                        </View>

                        <ThemedText style={[styles.cardTitle, { color: textColor }]}>
                            Trainer Verification & Bio
                        </ThemedText>
                        <ThemedText style={[styles.cardDesc, { color: secondaryText }]}>
                            Verify credentials, get the coach badge, and connect to local facilities.
                        </ThemedText>

                        <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
                            <ThemedText style={[styles.cardActionText, { color: primaryColor }]}>
                                Apply For Verification
                            </ThemedText>
                            <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                        </View>
                    </Pressable>
                </Animated.View>

                {/* 5. Section: Creator Marketplace */}
                <Animated.View entering={FadeInDown.delay(240).duration(280)} style={styles.section}>
                    <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                        COMMERCE & MONETIZATION
                    </ThemedText>

                    <Pressable
                        onPress={() => {
                            Alert.alert('Marketplace', 'GymSocial Creator Marketplace is launching soon! You will be able to sell programs, merchandise & coaching slots directly.');
                        }}
                        style={({ pressed }) => [
                            styles.card,
                            { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }
                        ]}
                    >
                        <View style={styles.cardHeaderRow}>
                            <View style={[styles.iconBox, { backgroundColor: badgeBg }]}>
                                <IconSymbol name="bag.fill" size={20} color={primaryColor} />
                            </View>
                            <View style={[styles.statusPill, { backgroundColor: badgeBg }]}>
                                <ThemedText style={[styles.statusPillText, { color: secondaryText }]}>
                                    SOON
                                </ThemedText>
                            </View>
                        </View>

                        <ThemedText style={[styles.cardTitle, { color: textColor }]}>
                            Creator Marketplace
                        </ThemedText>
                        <ThemedText style={[styles.cardDesc, { color: secondaryText }]}>
                            Sell custom workout programs, coaching slots, and gym merchandise.
                        </ThemedText>
                    </Pressable>
                </Animated.View>

                {/* Footer Watermark */}
                <View style={styles.footer}>
                    <ThemedText style={[styles.footerText, { color: secondaryText }]}>
                        GymSocial Business Network
                    </ThemedText>
                </View>
            </ScrollView>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    sidebarContainer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        zIndex: 10000,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 14,
        borderBottomWidth: 1,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    proBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    proBadgeText: {
        fontSize: 9.5,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
    },
    scrollContent: {
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 28,
        gap: 16,
    },
    profileCard: {
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        gap: 12,
    },
    profileTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    profileDetails: {
        flex: 1,
    },
    profileName: {
        fontSize: 15,
        fontWeight: '700',
    },
    profileHandle: {
        fontSize: 12,
        marginTop: 1,
    },
    creatorBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 4,
        borderRadius: 6,
    },
    creatorBadgeText: {
        fontSize: 9.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    metricStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingVertical: 8,
        borderRadius: 10,
    },
    metricItem: {
        alignItems: 'center',
    },
    metricVal: {
        fontSize: 13,
        fontWeight: '800',
    },
    metricLabel: {
        fontSize: 10.5,
        marginTop: 2,
    },
    metricDivider: {
        width: 1,
        height: 18,
    },
    section: {
        gap: 8,
    },
    sectionHeading: {
        fontSize: 10.5,
        fontWeight: '800',
        letterSpacing: 0.8,
        paddingHorizontal: 2,
    },
    card: {
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        gap: 6,
    },
    cardHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    iconBox: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
    },
    liveDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
    },
    statusPillText: {
        fontSize: 9.5,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    cardDesc: {
        fontSize: 12.5,
        lineHeight: 17,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 6,
        paddingTop: 8,
        borderTopWidth: 1,
    },
    cardActionText: {
        fontSize: 12,
        fontWeight: '700',
    },
    footer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
    },
    footerText: {
        fontSize: 11,
        fontWeight: '600',
    },
});
