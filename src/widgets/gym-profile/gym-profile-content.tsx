import { GymEvents } from './gym-events';
import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { GymMembership, GymPlanSummary, GymProfile } from '@/types';
import { CommunityTab } from '@/widgets/gym-profile/community-tab';
import { FacilitiesTab } from '@/widgets/gym-profile/facilities-tab';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { OverviewTab } from '@/widgets/gym-profile/overview-tab';
import { PlansTab } from '@/widgets/gym-profile/plans-tab';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { PostGrid } from '@/widgets/shared/post-grid';
import { formatMembershipEnd, formatPlanPrice, formatShortDate, getEffectiveMembershipStatus, getMembershipBalance, getStatusLabel } from '@/utils/membership';
import { shareGym } from '@/utils/share';
import * as Haptics from 'expo-haptics';
import { withTimeout } from '@/utils/with-timeout';
import { useMembershipSync } from '@/hooks/use-membership-sync';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { type ComponentRef, useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


const TABS = ['Overview', 'Plans', 'Facilities', 'Community', 'Posts', 'Reviews'] as const;
const PROFILE_GUTTER = 16;
type Tab = (typeof TABS)[number];



interface GymProfileContentProps {
    data: GymProfile & { isVerified?: boolean; isOwner?: boolean };
    openMemberships?: boolean;
}

export function GymProfileContent({ data, openMemberships = false }: GymProfileContentProps) {

    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useAuth();
    const [plans, setPlans] = useState<GymProfile['pricing']>(data.pricing ?? []);
    const [previousPricing, setPreviousPricing] = useState(data.pricing);
    if (previousPricing !== data.pricing) {
        setPreviousPricing(data.pricing);
        setPlans(data.pricing ?? []);
    }
    const [activeTab, setActiveTab] = useState<Tab>('Overview');
    const tabScroll = useRef<ComponentRef<typeof ScrollView>>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followerCount, setFollowerCount] = useState<number>(() => {
        const parsed = parseInt(data.followers, 10);
        return isNaN(parsed) ? 0 : parsed;
    });
    const [membershipStatus, setMembershipStatus] = useState<string | null>(null);
    const [membership, setMembership] = useState<GymMembership | null>(null);
    const ownMembership = GYM_SUBSCRIPTIONS_ENABLED && user && membership?.user_id === user.id && membership.gym_id === data.id ? membership : null;
    const balanceDue = ownMembership && ownMembership.status !== 'pending' && ownMembership.status !== 'rejected'
        ? getMembershipBalance(ownMembership) : 0;
    const [activeMemberCount, setActiveMemberCount] = useState(0);
    const [activePlanName, setActivePlanName] = useState<string | null>(null);
    const [isOwner, setIsOwner] = useState(Boolean(data.isOwner));
    const [members, setMembers] = useState<any[]>([]);
    const [pendingRequests, setPendingRequests] = useState<any[]>([]);
    const [followersModalVisible, setFollowersModalVisible] = useState(false);
    const [followersList, setFollowersList] = useState<any[]>([]);
    const [followersLoading, setFollowersLoading] = useState(false);
    const [followersError, setFollowersError] = useState<string | null>(null);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');

    // Keep isOwner in sync if prop changes
    const [previousIsOwner, setPreviousIsOwner] = useState(data.isOwner);
    if (previousIsOwner !== data.isOwner) {
        setPreviousIsOwner(data.isOwner);
        if (typeof data.isOwner === 'boolean') {
            setIsOwner(data.isOwner);
        }
    }

    const [requestState, setRequestState] = useState<'loading' | 'ready' | 'error'>('loading');
    const refreshId = useRef(0);

    const refreshMembershipState = useCallback(async (ownerOverride?: boolean) => {
        if (!GYM_SUBSCRIPTIONS_ENABLED) return;
        const id = ++refreshId.current;
        try {
            const { isOwner: owner } = ownerOverride !== undefined || data.isOwner !== undefined
                ? { isOwner: ownerOverride ?? data.isOwner }
                : await withTimeout(GymService.isGymOwner(data.id));
            const memberRes = await withTimeout(GymService.getMembershipStatus(data.id));
            const canViewRoster = Boolean(owner) || memberRes.status === 'active';
            const [countRes, roster, requests] = await withTimeout(Promise.all([
                GymService.getActiveMemberCount(data.id),
                canViewRoster ? GymService.getGymMembers(data.id, owner) : Promise.resolve({ data: [], error: null }),
                owner ? GymService.getPendingRequests(data.id) : null,
            ]));
            if (id !== refreshId.current) return;
            if (roster.error || requests?.error) throw roster.error || requests?.error;
            if (!countRes.error) setActiveMemberCount(countRes.count ?? 0);
            setMembershipStatus(memberRes.status);
            setMembership(memberRes.membership);
            setActivePlanName(memberRes.planName || null);
            setIsOwner(Boolean(owner));
            setMembers(roster.data || []);
            setPendingRequests(requests?.data || []);
            setRequestState('ready');
        } catch {
            if (id === refreshId.current) setRequestState('error');
        }
    }, [data.id, data.isOwner]);

    useMembershipSync('gym_id', data.id, refreshMembershipState);

    const followVersion = useRef(0);
    useFocusEffect(useCallback(() => {
        const version = ++followVersion.current;
        let active = true;
        const fetchStatus = async () => {
            const [followRes, followerCountRes] = await Promise.all([
                user?.id ? GymService.isFollowingGym(data.id) : { isFollowing: false, error: null },
                GymService.getFollowerCount(data.id),
            ]);
            if (!active || version !== followVersion.current) return;
            if (!followRes.error) setIsFollowing(followRes.isFollowing);
            if (!followerCountRes.error && followerCountRes.count !== undefined) {
                setFollowerCount(followerCountRes.count);
            }
        };
        void fetchStatus().catch(() => undefined);
        return () => { active = false; };
    }, [data.id, user?.id]));

    const handleApprove = async (membershipId: string) => {
        const { error } = await withTimeout(GymService.approveMember(membershipId));
        if (error) throw error;
        setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
        await refreshMembershipState(true);
    };

    const handleReject = async (membershipId: string) => {
        const { error } = await withTimeout(GymService.rejectMember(membershipId));
        if (error) throw error;
        setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
        await refreshMembershipState(true);
    };

    const handleRemoveMember = async (membershipId: string) => {
        if (!isOwner) throw new Error('Only the gym owner can remove subscribers.');
        const { error } = await withTimeout(GymService.removeMember(membershipId));
        if (error) throw error;
        setMembers(prev => prev.map(m => m.id === membershipId ? { ...m, status: 'cancelled' } : m));
    };

    const promptLogin = () => {
        Alert.alert(
            'Sign in required',
            'Please log in to continue.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Log In', onPress: () => router.push('/(auth)/login') },
            ]
        );
    };

    const [followBusy, setFollowBusy] = useState(false);
    const handleFollow = async () => {
        if (!user) {
            promptLogin();
            return;
        }
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        if (followBusy) return;
        followVersion.current++;
        setFollowBusy(true);
        const prev = isFollowing;
        setIsFollowing(!prev);
        setFollowerCount(c => (!prev ? c + 1 : Math.max(0, c - 1)));
        try {
            const { error } = prev
                ? await GymService.unfollowGym(data.id)
                : await GymService.followGym(data.id);
            if (error) throw error;
        } catch (err: any) {
            setIsFollowing(prev);
            setFollowerCount(c => (prev ? c + 1 : Math.max(0, c - 1)));
            Alert.alert('Error', err.message || 'Failed to update follow status');
        } finally {
            setFollowBusy(false);
        }
    };

    const handleJoin = async (selectedPlan?: GymPlanSummary) => {
        if (!GYM_SUBSCRIPTIONS_ENABLED) return;
        if (!user) {
            promptLogin();
            return;
        }
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        const prevStatus = membershipStatus;
        if (selectedPlan && (prevStatus === 'active' || prevStatus === 'paused')) {
            Alert.alert('Membership Already Exists', 'Contact the gym to change your current plan.');
            return;
        }
        if (!selectedPlan && (prevStatus === 'active' || prevStatus === 'pending')) {
            const isPending = prevStatus === 'pending';
            Alert.alert(
                isPending ? 'Cancel Request' : 'Unsubscribe',
                isPending
                    ? `Withdraw your subscription request for ${data.name || 'this gym'}?`
                    : `Unsubscribe from ${data.name || 'this gym'}? You can request to subscribe again.`,
                [
                    { text: 'Keep', style: 'cancel' },
                    {
                        text: isPending ? 'Cancel Request' : 'Unsubscribe',
                        style: 'destructive',
                        onPress: async () => {
                            setMembershipStatus('cancelled');
                            setActivePlanName(null);
                            try {
                                const { error } = await withTimeout(GymService.leaveGym(data.id, prevStatus));
                                if (error) throw error;
                            } catch (err: any) {
                                setMembershipStatus(prevStatus);
                                Alert.alert('Error', err.message || (isPending ? 'Could not cancel request' : 'Could not unsubscribe'));
                            }
                        },
                    },
                ]
            );
            return;
        }

        setMembershipStatus('pending');
        if (selectedPlan?.name) setActivePlanName(selectedPlan.name);
        try {
            const { error } = await withTimeout(GymService.requestToJoin(data.id, selectedPlan));
            if (error) throw error;
        } catch (err: any) {
            setMembershipStatus(prevStatus);
            setActivePlanName(activePlanName);
            Alert.alert('Error', err.message || 'Could not request a subscription');
        }
    };

    const loadFollowers = useCallback(async () => {
        setFollowersLoading(true);
        setFollowersError(null);
        try {
            const { data: list, error } = await GymService.getFollowers(data.id);
            if (error) throw error;
            setFollowersList(list);
        } catch (err: any) {
            setFollowersError(err?.message || 'Could not load followers.');
        } finally {
            setFollowersLoading(false);
        }
    }, [data.id]);

    const handleOpenFollowers = () => {
        setFollowersModalVisible(true);
        void loadFollowers();
    };

    const handleShare = async () => {
        await shareGym(data);
    };

    const handleEditGym = () => {
        router.push(`/gym/${data.id}/edit` as any);
    };

    const handleOpenMap = () => {
        const directMapUrl = (data.mapUrl || '').trim();
        if (directMapUrl && /^https?:\/\//i.test(directMapUrl)) {
            Linking.openURL(directMapUrl).catch(() => {
                Alert.alert('Error', 'Unable to open map link');
            });
            return;
        }

        if (!data.location) return;
        const trimmed = data.location.trim();

        // If location is already a direct map link (e.g. https://maps.app.goo.gl/..., https://goo.gl/maps/...)
        if (/^https?:\/\//i.test(trimmed)) {
            Linking.openURL(trimmed).catch(() => {
                Alert.alert('Error', 'Unable to open map link');
            });
            return;
        }

        const query = encodeURIComponent(trimmed);

        if (Platform.OS === 'ios') {
            const appleMapsUrl = `maps:?q=${query}`;
            Linking.canOpenURL(appleMapsUrl).then((supported) => {
                if (supported) {
                    Linking.openURL(appleMapsUrl);
                } else {
                    Linking.openURL(`https://maps.google.com/?q=${query}`);
                }
            }).catch(() => {
                Linking.openURL(`https://maps.google.com/?q=${query}`);
            });
        } else if (Platform.OS === 'android') {
            const geoUrl = `geo:0,0?q=${query}`;
            Linking.openURL(geoUrl).catch(() => {
                Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
            });
        } else {
            Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`);
        }
    };

    const handleTabChange = (tab: Tab) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        setActiveTab(tab);
        if (tab === 'Reviews') tabScroll.current?.scrollToEnd({ animated: true });
    };

    const contact = (data as any).contact || {};
    const handleCall = () => {
        if (!contact.phone) return;
        Linking.openURL(`tel:${contact.phone}`).catch(() => {
            Alert.alert('Error', 'Unable to start a phone call');
        });
    };
    const handleEmail = () => {
        if (!contact.email) return;
        Linking.openURL(`mailto:${contact.email}`).catch(() => {
            Alert.alert('Error', 'Unable to open your email app');
        });
    };
    const handleWebsite = () => {
        if (!contact.website) return;
        const trimmed = contact.website.trim();
        const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        Linking.openURL(url).catch(err => {
            console.warn('Could not open website URL:', err);
            Alert.alert('Error', 'Unable to open website link');
        });
    };

    const enquire = (title: string) => {
        if (data.ownerId) {
            if (!user) return promptLogin();
            router.push({
                pathname: '/messages/[id]',
                params: { id: data.ownerId, enquiry: `Hi, could you tell me more about the ${title} plan at ${data.name}?` },
            });
        } else if (contact.phone) handleCall();
        else if (contact.email) handleEmail();
        else if (contact.website) handleWebsite();
        else Alert.alert('Contact unavailable', 'This gym has not added contact details yet.');
    };

    const renderTabContent = (tab: Tab) => {
        switch (tab) {
            case 'Overview':
                return (
                    <>
                        {ownMembership && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`View my membership at ${data.name}`}
                                onPress={() => router.push({ pathname: '/my-memberships' as any, params: { gymId: data.id } })}
                                style={[styles.membershipCard, { backgroundColor: cardBg, borderColor }]}
                            >
                                <View style={styles.membershipCardHeading}>
                                    <ThemedText type="defaultSemiBold">My Membership</ThemedText>
                                    <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                                </View>
                                <ThemedText>{ownMembership.plan_name || 'Standard Membership'} · {getStatusLabel(getEffectiveMembershipStatus(ownMembership))}</ThemedText>
                                {ownMembership.end_date && (
                                    <ThemedText style={{ color: secondaryText }}>
                                        Valid through {formatMembershipEnd(ownMembership.end_date, ownMembership.membership_timezone)}
                                    </ThemedText>
                                )}
                                {balanceDue > 0 && (
                                    <ThemedText style={{ color: secondaryText }}>
                                        {formatPlanPrice(balanceDue, ownMembership.plan_currency)} due
                                    </ThemedText>
                                )}
                                {ownMembership.upcoming_term && (
                                    <ThemedText style={{ color: secondaryText }}>
                                        Next: {ownMembership.upcoming_term.plan_name || 'Standard Membership'} · {formatShortDate(ownMembership.upcoming_term.start_date, ownMembership.membership_timezone)}
                                    </ThemedText>
                                )}
                            </Pressable>
                        )}
                        <OverviewTab
                            gymId={data.id}
                            isOwner={isOwner}
                            amenities={data.amenities || []}
                            equipment={data.equipment || []}
                            plans={plans}
                            gallery={data.gallery || []}
                            trainers={data.trainers || []}
                            reviews={data.reviews || []}
                            rating={data.rating}
                            faqs={data.faqs || []}
                            onNavigateTab={tab => handleTabChange(tab)}
                            onOpenReviews={() => handleTabChange('Reviews')}
                            onAddPhoto={handleEditGym}
                        />
                    </>
                );
            case 'Posts':
                return (
                    <View style={styles.postsWrapper}>
                        <GymEvents gymId={data.id} isOwner={isOwner} address={data.location} />
                        <PostGrid gymId={data.id} showTabs={false} />
                    </View>
                );
            case 'Reviews':
                return (
                    <ReviewsSection
                        gymId={data.id}
                        reviews={data.reviews ?? []}
                        averageRating={data.rating ?? 0}
                        totalReviews={data.reviews?.length ?? 0}
                    />
                );
            case 'Plans':
                return (

                    <PlansTab
                        gymId={data.id}
                        isOwner={isOwner}
                        plans={plans}
                        setPlans={setPlans}
                        membershipStatus={membershipStatus}
                        activePlanName={activePlanName}
                        onEnquire={enquire}
                        onSelectPlan={plan => { void handleJoin(plan); }}
                    />
                );
            case 'Facilities':
                return (
                    <FacilitiesTab
                        gymId={data.id}
                        isOwner={isOwner}
                        initialAmenities={data.amenities || []}
                        initialEquipment={data.equipment || []}
                        gallery={data.gallery || []}
                        onAddPhoto={handleEditGym}
                    />
                );
            case 'Community':
                return (
                    <CommunityTab
                        ownerId={data.ownerId}
                        subscribersOnly={openMemberships && isOwner}
                        gymId={data.id}
                        isOwner={isOwner}
                        isActiveSubscriber={membershipStatus === 'active'}
                        initialTrainers={data.trainers || []}
                        members={members}
                        pendingRequests={pendingRequests}
                        plans={plans}
                        onRefreshMembers={() => refreshMembershipState(true)}
                        onApproveRequest={handleApprove}
                        onRejectRequest={handleReject}
                        onRemoveMember={handleRemoveMember}
                    />
                );
            default:
                return null;
        }
    };

    if (GYM_SUBSCRIPTIONS_ENABLED && openMemberships && isOwner) {
        return (
            <View style={[styles.mainWrapper, { backgroundColor, paddingTop: insets.top }]}>
                <View style={[styles.contentInner, styles.managementHeader, { borderColor }]}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Go back"
                        style={styles.backButton}
                        onPress={() => router.canGoBack() ? router.back() : router.replace(`/gym/${data.id}` as any)}>
                        <IconSymbol name="chevron.left" size={22} color={textColor} />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                        <ThemedText style={{ color: secondaryText, fontSize: 13 }} numberOfLines={1}>{data.name}</ThemedText>
                        <ThemedText accessibilityRole="header" style={styles.managementTitle}>Manage subscribers</ThemedText>
                    </View>
                </View>
                <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
                    <View style={[styles.contentInner, styles.communityContentGutter]}>
                        {requestState === 'loading' ? <ActivityIndicator style={{ margin: 24 }} color={primaryColor} /> :
                            requestState === 'error' ? (
                                <Pressable accessibilityRole="button" onPress={() => {
                                    setRequestState('loading');
                                    void refreshMembershipState();
                                }}>
                                    <ThemedText style={{ padding: 16, color: primaryColor }}>Could not load subscriber details. Tap to retry.</ThemedText>
                                </Pressable>
                            ) : (
                                <>
                                    {!pendingRequests.length && (
                                        <ThemedText style={{ padding: 16, color: secondaryText }}>No pending subscription requests.</ThemedText>
                                    )}
                                    {renderTabContent('Community')}
                                </>
                            )}
                    </View>
                </ScrollView>
            </View>
        );
    }

    return (
        <View style={[styles.mainWrapper, { backgroundColor, paddingTop: insets.top }]}>
            <ScrollView
                style={styles.container}
                contentContainerStyle={{ paddingBottom: Math.max(24, insets.bottom) }}
                stickyHeaderIndices={[2]}
                showsVerticalScrollIndicator={false}
            >
                {/* ===== HERO ===== */}
                <GymHeader
                    imageUrl={data.headerUrl || ''}
                    isOwner={isOwner}
                    onShare={handleShare}
                    onEdit={handleEditGym}
                />

                {/* ===== INFO CARD ===== */}
                <View>
                    {GYM_SUBSCRIPTIONS_ENABLED && requestState === 'error' && (
                        <Pressable accessibilityRole="button" onPress={() => void refreshMembershipState()}>
                            <ThemedText style={{ padding: 16, color: primaryColor }}>Membership information may be outdated. Tap to retry.</ThemedText>
                        </Pressable>
                    )}
                    <GymInfoCard
                        name={data.name}
                        about={data.about}
                        location={data.location || ''}
                        rating={data.rating}
                        logoUrl={data.logoUrl || ''}
                        hours={data.access}
                        isVerified={data.isVerified}
                        stats={{
                            followers: followerCount,
                            members: activeMemberCount,
                            coaches: data.trainers?.length || 0,
                        }}
                        phone={contact.phone}
                        email={contact.email}
                        website={contact.website}
                        onPressLocation={handleOpenMap}
                        onPressCall={handleCall}
                        onPressEmail={handleEmail}
                        onPressWebsite={handleWebsite}
                        isOwner={isOwner}
                        isFollowing={isFollowing}
                        followBusy={followBusy}
                        onPressFollow={handleFollow}
                        onPressFollowers={handleOpenFollowers}
                        membershipStatus={membershipStatus}
                        onPressJoin={
                            !GYM_SUBSCRIPTIONS_ENABLED || requestState !== 'ready' ||
                            (!plans.length && membershipStatus !== 'active' && membershipStatus !== 'pending')
                                ? undefined
                                : () => {
                                    if (membershipStatus !== 'active' && membershipStatus !== 'pending') {
                                        handleTabChange('Plans');
                                        return;
                                    }
                                    void handleJoin();
                                }
                        }
                    />
                    {isOwner && !GYM_SUBSCRIPTIONS_ENABLED && (
                        <Pressable accessibilityRole="button"
                            onPress={() => router.push({ pathname: '/create-post', params: { gymId: data.id } })}
                            style={[styles.ownerBadgeRow, { borderColor, backgroundColor: cardBg }]}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.ownerBadgeTitle}>Post a gym update</ThemedText>
                                <ThemedText style={[styles.ownerBadgeSubtitle, { color: secondaryText }]}>Share news and announcements with followers</ThemedText>
                            </View>
                            <IconSymbol name="chevron.right" size={18} color={secondaryText} />
                        </Pressable>
                    )}
                    {GYM_SUBSCRIPTIONS_ENABLED && isOwner && (
                        <Pressable accessibilityRole="button"
                            onPress={() => router.push({ pathname: '/gym/[id]', params: { id: data.id, section: 'memberships' } })}
                            style={[styles.ownerBadgeRow, { borderColor, backgroundColor: cardBg }]}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.ownerBadgeTitle}>Manage subscribers</ThemedText>
                                <ThemedText style={styles.ownerBadgeSubtitle}>
                                    {pendingRequests.length ? `${pendingRequests.length} pending · ` : ''}Requests, payments and renewals
                                </ThemedText>
                            </View>
                            <IconSymbol name="chevron.right" size={18} color={secondaryText} />
                        </Pressable>
                    )}

                </View>

                <View style={{ backgroundColor }}>
                    <View style={[styles.contentInner, styles.tabBarWrapper]}>

                        <ScrollView
                            ref={tabScroll}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={[styles.tabBar, { borderBottomColor: borderColor }]}
                            contentContainerStyle={styles.tabBarItems}
                        >
                            {TABS.map(tab => {
                                const isActive = activeTab === tab;
                                const requests = GYM_SUBSCRIPTIONS_ENABLED && tab === 'Community' && isOwner ? pendingRequests.length : 0;
                                return (
                                    <Pressable
                                        key={tab}
                                        accessibilityRole="tab"
                                        accessibilityLabel={requests ? `Community, ${requests} pending subscription ${requests === 1 ? 'request' : 'requests'}` : tab}
                                        accessibilityState={{ selected: isActive }}
                                        onPress={() => handleTabChange(tab)}
                                        style={styles.tabButton}
                                    >
                                        <ThemedText
                                            numberOfLines={1}
                                            adjustsFontSizeToFit
                                            minimumFontScale={0.85}
                                            style={[
                                                styles.tabButtonText,
                                                {
                                                    color: isActive ? textColor : secondaryText,
                                                    fontWeight: isActive ? '700' : '500',
                                                },
                                            ]}
                                        >
                                            {tab}
                                        </ThemedText>
                                        {requests > 0 && (
                                            <View style={[styles.requestBadge, { borderColor: backgroundColor }]}>
                                                <ThemedText style={styles.requestBadgeText}>{requests > 99 ? '99+' : requests}</ThemedText>
                                            </View>
                                        )}
                                        {isActive && (
                                            <View
                                                pointerEvents="none"
                                                style={[styles.tabUnderline, { backgroundColor: primaryColor }]}
                                            />
                                        )}
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>
                </View>

                <View style={[
                    styles.contentInner,
                    activeTab === 'Community' ? styles.communityContentGutter : activeTab !== 'Posts' && styles.tabContentGutter,
                ]}>
                    {renderTabContent(activeTab)}
                </View>
            </ScrollView>

            <Modal
                visible={followersModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => setFollowersModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setFollowersModalVisible(false)}
                >
                    <Pressable
                        style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}
                        onPress={e => e.stopPropagation()}
                    >
                        <View style={styles.modalHeader}>
                            <ThemedText accessibilityRole="header" style={styles.modalTitle}>
                                Followers ({followerCount.toLocaleString()})
                            </ThemedText>
                            <TouchableOpacity
                                accessibilityRole="button"
                                accessibilityLabel="Close followers list"
                                onPress={() => setFollowersModalVisible(false)}
                                style={styles.modalCloseButton}
                            >
                                <IconSymbol name="xmark" size={18} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        {followersLoading ? (
                            <View style={styles.modalStateContainer}>
                                <ActivityIndicator color={primaryColor} />
                                <ThemedText style={[styles.modalStateText, { color: secondaryText }]}>
                                    Loading followers…
                                </ThemedText>
                            </View>
                        ) : followersError ? (
                            <View style={styles.modalStateContainer}>
                                <ThemedText style={[styles.modalStateText, { color: secondaryText }]}>
                                    {followersError}
                                </ThemedText>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={loadFollowers}
                                    style={[styles.retryButton, { backgroundColor: primaryColor }]}
                                >
                                    <ThemedText style={[styles.retryButtonText, { color: backgroundColor }]}>
                                        Try Again
                                    </ThemedText>
                                </Pressable>
                            </View>
                        ) : followersList.length === 0 ? (
                            <View style={styles.modalStateContainer}>
                                <ThemedText style={[styles.modalStateText, { color: secondaryText }]}>
                                    No followers yet.
                                </ThemedText>
                            </View>
                        ) : (
                            <FlatList
                                data={followersList}
                                keyExtractor={(item) => item.user_id}
                                style={styles.followersList}
                                renderItem={({ item }) => (
                                    <Pressable
                                        accessibilityRole="button"
                                        style={styles.followerRow}
                                        onPress={() => {
                                            setFollowersModalVisible(false);
                                            if (item.user?.id) {
                                                router.push({
                                                    pathname: '/user/[id]' as any,
                                                    params: { id: item.user.id },
                                                });
                                            }
                                        }}
                                    >
                                        <UserIdentity
                                            layout="row"
                                            size={42}
                                            user={{
                                                id: item.user?.id || item.user_id,
                                                name: item.user?.full_name || item.user?.username || 'Athlete',
                                                avatar: item.user?.avatar_url,
                                                isVerified: item.user?.is_verified,
                                            }}
                                            subtitle={item.user?.username ? `@${item.user.username}` : undefined}
                                        />
                                    </Pressable>
                                )}
                            />
                        )}
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    membershipCard: {
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 14,
        padding: 14,
        gap: 5,
        marginBottom: 14,
    },
    membershipCardHeading: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    mainWrapper: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    contentInner: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    managementHeader: {
        flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, borderBottomWidth: StyleSheet.hairlineWidth,
    },
    managementTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
    backButton: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
    ownerBadgeRow: {
        marginHorizontal: 16,
        marginTop: 14,
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    ownerBadgeTitle: {
        fontSize: 13,
        fontWeight: '800',
    },
    ownerBadgeSubtitle: {
        fontSize: 11,
        opacity: 0.75,
        marginTop: 2,
    },
    editPill: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
    },
    editPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    tabBarWrapper: {
        paddingHorizontal: PROFILE_GUTTER,
        paddingBottom: 6,
    },
    tabContentGutter: {
        paddingHorizontal: PROFILE_GUTTER,
    },
    communityContentGutter: {
        paddingHorizontal: 10,
    },
    tabBar: {
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tabBarItems: {
        flexGrow: 1,
        flexDirection: 'row',
        paddingTop: 3,
        gap: 2,
    },
    tabButton: {
        flexGrow: 1,
        minWidth: 44,
        minHeight: 44,
        paddingHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabButtonText: {
        textAlign: 'center',
        fontSize: 12,
    },
    tabUnderline: {
        position: 'absolute',
        bottom: 0,
        left: 5,
        right: 5,
        height: 3,
        borderTopLeftRadius: 2,
        borderTopRightRadius: 2,
    },
    requestBadge: {
        position: 'absolute',
        top: -1,
        right: -2,
        minWidth: 19,
        height: 18,
        paddingHorizontal: 3,
        borderRadius: 9,
        borderWidth: 1,
        backgroundColor: '#B42318',
        alignItems: 'center',
        justifyContent: 'center',
    },
    requestBadgeText: {
        color: '#fff',
        fontSize: 10,
        lineHeight: 12,
        fontWeight: '700',
    },
    postsWrapper: {
        paddingHorizontal: PROFILE_GUTTER - 12,
        minHeight: 280,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 440,
        maxHeight: '75%',
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    modalCloseButton: {
        minWidth: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalStateContainer: {
        paddingVertical: 28,
        alignItems: 'center',
        gap: 10,
    },
    modalStateText: {
        fontSize: 13,
        textAlign: 'center',
    },
    retryButton: {
        minHeight: 44,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryButtonText: {
        fontSize: 13,
        fontWeight: '700',
    },
    followersList: {
        maxHeight: 360,
    },
    followerRow: {
        minHeight: 54,
        paddingVertical: 6,
        justifyContent: 'center',
    },
});


