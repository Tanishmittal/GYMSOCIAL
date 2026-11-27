import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useHubPage } from '@/pages/hub/useHubPage';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { useNavigation } from '@/ui-state/navigation-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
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

function GymActivityCounts({ gymId }: { gymId: string }) {
    const secondaryText = useThemeColor({}, 'secondary');
    const [counts, setCounts] = useState<(number | null | undefined)[]>([undefined, undefined, undefined]);

    useEffect(() => {
        const controller = new AbortController();
        const updateCount = (index: number, count: number | null) => {
            if (controller.signal.aborted) return;
            setCounts(previous => previous.map((value, i) => i === index ? count : value));
        };
        [
            GymService.getFollowerCount(gymId, controller.signal),
            GymService.getActiveMemberCount(gymId, controller.signal),
            GymService.getPendingRequestCount(gymId, controller.signal),
        ].forEach((request, index) => {
            void request.then(
                result => updateCount(index, result.error ? null : result.count ?? 0),
                () => updateCount(index, null),
            );
        });
        const timer = setTimeout(() => {
            controller.abort();
            setCounts(previous => previous.map(value => value ?? null));
        }, 8000);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [gymId]);

    if (counts.every(count => count === undefined)) {
        return <ThemedText style={[styles.gymMetric, { color: secondaryText }]}>Loading stats…</ThemedText>;
    }
    if (counts.every(count => count === null)) {
        return <ThemedText style={[styles.gymMetric, { color: secondaryText }]}>Stats unavailable</ThemedText>;
    }

    return (
        <ThemedText style={[styles.gymMetric, { color: secondaryText }]}>
            {counts[0] ?? '—'} followers · {counts[1] ?? '—'} subscribers
            {(counts[2] ?? 0) > 0 ? `\n${counts[2]} pending subscription ${counts[2] === 1 ? 'request' : 'requests'}` : ''}
        </ThemedText>
    );
}

export function CreatorHubSidebar() {
    const { isHubOpen, setHubOpen } = useNavigation();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isDesktop = width >= 1024;
    const { user } = useAuth();
    const userId = user?.id;
    const [identity, setIdentity] = useState<Awaited<ReturnType<typeof ProfileService.getProfileDetails>>['data']>(undefined);
    const [profileError, setProfileError] = useState(false);
    const [profileAttempt, setProfileAttempt] = useState(0);

    useEffect(() => {
        if (!isHubOpen || !userId) return;
        let active = true;
        ProfileService.getProfileDetails(userId).then(({ data }) => {
            if (!active) return;
            setProfileError(!data);
            if (data) setIdentity(data);
        }).catch(() => {
            if (active) setProfileError(true);
        });
        return () => { active = false; };
    }, [isHubOpen, userId, profileAttempt]);

    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const backgroundColor = useThemeColor({}, 'background');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const { myGyms, hasGyms, gymCount, loading, gymsError, loadMyGyms } = useHubPage(isHubOpen);
    const [gymsExpanded, setGymsExpanded] = useState(false);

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

    const profile = identity?.id === userId ? identity : null;
    const displayName = profile?.fullName || (profileError || !userId ? 'Profile unavailable' : 'Loading profile…');
    const username = profile?.username ? `@${profile.username}` : null;
    const avatarUrl = profile?.avatarUrl;

    const sidebarWidth = isDesktop ? 380 : Math.min(width * 0.80, 340);

    return (
        <Animated.View
            entering={SlideInLeft.duration(280)}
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
                        <TouchableOpacity
                            style={[styles.avatarFrame, { backgroundColor: badgeBg, borderColor }]}
                            accessibilityRole="button"
                            accessibilityLabel="Open your profile"
                            onPress={() => handleNavigate('/(tabs)/profile')}
                        >
                            <Avatar uri={avatarUrl} name={profile?.fullName || 'Profile'} size={48} />
                        </TouchableOpacity>
                        <View style={styles.profileDetails}>
                            <ThemedText style={[styles.profileName, { color: textColor }]} numberOfLines={1}>
                                {displayName}
                            </ThemedText>
                            {username && <ThemedText style={[styles.profileHandle, { color: secondaryText }]} numberOfLines={1}>
                                {username}
                            </ThemedText>}
                            {profileError && userId && (
                                <Pressable accessibilityRole="button" onPress={() => {
                                    setProfileError(false);
                                    setProfileAttempt(attempt => attempt + 1);
                                }}>
                                    <ThemedText style={[styles.profileHandle, { color: primaryColor, fontWeight: '700' }]}>Retry profile</ThemedText>
                                </Pressable>
                            )}
                        </View>
                    </View>

                    {profile && (
                        <View style={[styles.socialStats, { backgroundColor: badgeBg }]}>
                            <View style={styles.socialStat}>
                                <ThemedText style={[styles.statValue, { color: textColor }]}>{profile.followersCount.toLocaleString()}</ThemedText>
                                <ThemedText style={[styles.profileHandle, { color: secondaryText }]}>Followers</ThemedText>
                            </View>
                            <View style={[styles.socialStat, styles.socialStatDivider, { borderColor }]}>
                                <ThemedText style={[styles.statValue, { color: textColor }]}>{profile.followingCount.toLocaleString()}</ThemedText>
                                <ThemedText style={[styles.profileHandle, { color: secondaryText }]}>Following</ThemedText>
                            </View>
                        </View>
                    )}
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
                    ) : gymsError ? (
                        <Pressable accessibilityRole="button" onPress={loadMyGyms} style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
                            <ThemedText>Could not load your gyms. Try again</ThemedText>
                        </Pressable>
                    ) : (
                        <View style={[styles.facilityPanel, { backgroundColor: cardColor, borderColor }]}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityState={hasGyms ? { expanded: gymsExpanded } : undefined}
                            onPress={hasGyms ? () => setGymsExpanded(expanded => !expanded) : () => handleNavigate('/business/landing')}
                            style={({ pressed }) => [
                                styles.facilitySummary,
                                { opacity: pressed ? 0.8 : 1 }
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
                                    ? 'Manage profiles, subscriber check-ins, passes & staff.'
                                    : 'Create public gym profile, list passes & attract local subscribers.'}
                            </ThemedText>

                            <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
                                <ThemedText style={[styles.cardActionText, { color: primaryColor }]}>
                                    {hasGyms ? (gymsExpanded ? 'Hide gyms' : 'Show gyms') : 'Register Facility'}
                                </ThemedText>
                                <IconSymbol name={hasGyms ? (gymsExpanded ? 'chevron.up' : 'chevron.down') : 'chevron.right'} size={14} color={secondaryText} />
                            </View>
                        </Pressable>
                        {hasGyms && gymsExpanded && (
                            <View style={[styles.gymList, { borderColor }]}>
                                {myGyms.map(gym => (
                                    <Pressable
                                        key={gym.id}
                                        accessibilityRole="button"
                                        onPress={() => handleNavigate(`/gym/${gym.id}`)}
                                        style={({ pressed }) => [styles.gymRow, { borderColor, opacity: pressed ? 0.65 : 1 }]}
                                    >
                                        <Avatar source={gym.avatar} name={gym.name} size={32} />
                                        <View style={styles.gymIdentity}>
                                            <ThemedText style={styles.gymName} numberOfLines={1}>{gym.name}</ThemedText>
                                            <GymActivityCounts key={`${userId}:${gym.id}`} gymId={gym.id} />
                                        </View>
                                        <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                                    </Pressable>
                                ))}
                                <Pressable accessibilityRole="button" style={styles.gymRow} onPress={() => handleNavigate('/business/landing')}>
                                    <IconSymbol name="plus" size={18} color={primaryColor} />
                                    <ThemedText style={[styles.gymName, { color: primaryColor }]}>Register another gym</ThemedText>
                                </Pressable>
                            </View>
                        )}
                        </View>
                    )}
                </Animated.View>

                <View style={styles.section}>
                    <ThemedText style={[styles.sectionHeading, { color: secondaryText }]}>
                        COACHING & CERTIFICATION
                    </ThemedText>
                    <View style={[styles.card, { backgroundColor: cardColor, borderColor }]}>
                        <ThemedText style={[styles.cardTitle, { color: textColor }]}>Trainer Verification</ThemedText>
                        <ThemedText style={[styles.cardDesc, { color: secondaryText }]}>Coming soon</ThemedText>
                    </View>
                </View>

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
    facilityPanel: {
        borderWidth: 1,
        borderRadius: 16,
    },
    facilitySummary: {
        padding: 14,
        gap: 8,
    },
    gymList: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    gymRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 48,
        paddingHorizontal: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'transparent',
    },
    gymName: {
        fontSize: 14,
        fontWeight: '600',
    },
    gymIdentity: {
        flex: 1,
        paddingVertical: 6,
    },
    gymMetric: {
        fontSize: 11,
        lineHeight: 16,
    },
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
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        gap: 14,
    },
    avatarFrame: {
        padding: 3,
        borderRadius: 28,
        borderWidth: 1,
    },
    socialStats: {
        flexDirection: 'row',
        paddingVertical: 10,
        borderRadius: 12,
    },
    socialStat: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    socialStatDivider: {
        borderStartWidth: StyleSheet.hairlineWidth,
    },
    statValue: {
        fontSize: 17,
        fontWeight: '700',
        fontVariant: ['tabular-nums'],
    },
    profileTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    profileDetails: {
        flex: 1,
    },
    profileName: {
        fontSize: 16,
        fontWeight: '700',
    },
    profileHandle: {
        fontSize: 12,
        marginTop: 1,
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
