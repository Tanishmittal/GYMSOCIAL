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
import { useFocusEffect, useRouter } from 'expo-router';
import React, { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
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
    const [activeTab, setActiveTab] = useState<Tab>(openMemberships && data.isOwner ? 'Community' : 'Overview');
    const tabScroll = useRef<ComponentRef<typeof ScrollView>>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followerCount, setFollowerCount] = useState<number>(() => {
        const parsed = parseInt(data.followers, 10);
        return isNaN(parsed) ? 0 : parsed;
    });
    const [membershipStatus, setMembershipStatus] = useState<string | null>(null);
    const [membership, setMembership] = useState<GymMembership | null>(null);
    const ownMembership = user && membership?.user_id === user.id && membership.gym_id === data.id ? membership : null;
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

    const [previousMembershipRequest, setPreviousMembershipRequest] = useState({ openMemberships: false, isOwner: false });
    if (previousMembershipRequest.openMemberships !== Boolean(openMemberships) || previousMembershipRequest.isOwner !== isOwner) {
        setPreviousMembershipRequest({ openMemberships: Boolean(openMemberships), isOwner });
        if (openMemberships && isOwner) {
            setActiveTab('Community');
        }
    }

    const refreshMembershipState = useCallback(async (ownerOverride?: boolean) => {
        const [memberRes, ownerRes, countRes] = await Promise.all([
            GymService.getMembershipStatus(data.id),
            ownerOverride !== undefined
                ? Promise.resolve({ isOwner: ownerOverride })
                : (data.isOwner !== undefined ? Promise.resolve({ isOwner: data.isOwner }) : GymService.isGymOwner(data.id)),
            GymService.getActiveMemberCount(data.id),
        ]);
        if (!countRes.error) setActiveMemberCount(countRes.count ?? 0);
        setMembershipStatus(memberRes.status);
        setMembership(memberRes.membership);
        setActivePlanName(memberRes.planName || null);
        setIsOwner(ownerRes.isOwner);

        if (ownerRes.isOwner) {
            const [membersRes, pendingRes] = await Promise.all([
                GymService.getGymMembers(data.id, true),
                GymService.getPendingRequests(data.id),
            ]);
            setMembers(membersRes.data || []);
            setPendingRequests(pendingRes.data || []);
        } else {
            const { data: membersRes } = await GymService.getGymMembers(data.id, false);
            setMembers(membersRes || []);
            setPendingRequests([]);
        }
    }, [data.id, data.isOwner]);

    useFocusEffect(useCallback(() => {
        void refreshMembershipState();
    }, [refreshMembershipState]));

    // Fetch follow/membership status on mount and subscribe to realtime gym_members changes
    useEffect(() => {
        let active = true;
        const fetchStatus = async () => {
            const [followRes, followerCountRes] = await Promise.all([
                GymService.isFollowingGym(data.id),
                GymService.getFollowerCount(data.id),
            ]);
            if (!active) return;
            setIsFollowing(followRes.isFollowing);
            if (followerCountRes?.count !== undefined) {
                setFollowerCount(followerCountRes.count);
            }
        };
        fetchStatus();

        const unsubscribe = GymService.subscribeToGymMembers(data.id, () => {
            void refreshMembershipState();
        });

        return () => {
            active = false;
            unsubscribe();
        };
    }, [data.id, refreshMembershipState]);

    const handleApprove = async (membershipId: string) => {
        const { error } = await GymService.approveMember(membershipId);
        if (error) throw error;
        setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
        const { data: newMembers, error: refreshError } = await GymService.getGymMembers(data.id, true);
        if (!refreshError) setMembers(newMembers || []);
    };

    const handleReject = async (membershipId: string) => {
        const { error } = await GymService.rejectMember(membershipId);
        if (error) throw error;
        setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
    };

    const handleRemoveMember = async (membershipId: string) => {
        if (!isOwner) throw new Error('Only the gym owner can remove subscribers.');
        const { error } = await GymService.removeMember(membershipId);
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
                                const { error } = await GymService.leaveGym(data.id, prevStatus);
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
            const { error } = await GymService.requestToJoin(data.id, selectedPlan);
            if (error) throw error;
        } catch (err: any) {
            setMembershipStatus(prevStatus);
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

    // Selecting a plan expresses join intent; never triggers the leave flow
    // and is a no-op for existing members.
    const handleShare = async () => {
        await shareGym(data);
    };

    const handleEditGym = () => {
        router.push(`/gym/${data.id}/edit` as any);
    };

    const handleOpenMap = () => {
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

    const renderTabContent = () => {
        switch (activeTab) {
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
                            plans={data.pricing || []}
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
                        <PostGrid gymId={data.id} />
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
                        initialPlans={data.pricing || []}
                        membershipStatus={membershipStatus}
                        activePlanName={activePlanName}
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
                        gymId={data.id}
                        isOwner={isOwner}
                        initialTrainers={data.trainers || []}
                        members={members}
                        pendingRequests={pendingRequests}
                        plans={data.pricing || []}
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
                        onPressFollow={handleFollow}
                        onPressFollowers={handleOpenFollowers}
                        membershipStatus={membershipStatus}
                        onPressJoin={handleJoin}
                    />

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
                                const requests = tab === 'Community' && isOwner ? pendingRequests.length : 0;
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
                    {renderTabContent()}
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


