import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { GymProfile } from '@/types';
import { CommunityTab } from '@/widgets/gym-profile/community-tab';
import { FacilitiesTab } from '@/widgets/gym-profile/facilities-tab';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { OverviewTab } from '@/widgets/gym-profile/overview-tab';
import { PlansTab } from '@/widgets/gym-profile/plans-tab';
import { shareGym } from '@/utils/share';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

const TABS = ['Overview', 'Plans', 'Facilities', 'Community'] as const;
type Tab = (typeof TABS)[number];

interface GymProfileContentProps {
    data: GymProfile & { isVerified?: boolean; isOwner?: boolean };
}

interface QuickStatProps {
    label: string;
    value: string | number;
    icon: string;
    cardBg: string;
    border: string;
    primaryColor: string;
}

function QuickStat({ label, value, icon, cardBg, border, primaryColor }: QuickStatProps) {
    return (
        <View style={[styles.statItem, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={[styles.statIconContainer]}>
                <IconSymbol name={icon as any} size={16} color={primaryColor} />
            </View>
            <View style={styles.statTextContainer}>
                <ThemedText style={styles.statValue}>{value}</ThemedText>
                <ThemedText style={styles.statLabel}>{label}</ThemedText>
            </View>
        </View>
    );
}

export function GymProfileContent({ data }: GymProfileContentProps) {
    const router = useRouter();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<Tab>('Overview');
    const [isFollowing, setIsFollowing] = useState(false);
    const [followerCount, setFollowerCount] = useState<number>(() => {
        const parsed = parseInt(data.followers, 10);
        return isNaN(parsed) ? 0 : parsed;
    });
    const [membershipStatus, setMembershipStatus] = useState<string | null>(null);
    const [isOwner, setIsOwner] = useState(Boolean(data.isOwner));
    const [members, setMembers] = useState<any[]>([]);
    const [pendingRequests, setPendingRequests] = useState<any[]>([]);

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // Keep isOwner in sync if prop changes
    useEffect(() => {
        if (typeof data.isOwner === 'boolean') {
            setIsOwner(data.isOwner);
        }
    }, [data.isOwner]);

    // Fetch follow/membership status on mount
    useEffect(() => {
        const fetchStatus = async () => {
            const [followRes, memberRes, ownerRes, followerCountRes] = await Promise.all([
                GymService.isFollowingGym(data.id),
                GymService.getMembershipStatus(data.id),
                data.isOwner !== undefined ? Promise.resolve({ isOwner: data.isOwner }) : GymService.isGymOwner(data.id),
                GymService.getFollowerCount(data.id),
            ]);
            setIsFollowing(followRes.isFollowing);
            setMembershipStatus(memberRes.status);
            setIsOwner(ownerRes.isOwner);
            if (followerCountRes?.count !== undefined) {
                setFollowerCount(followerCountRes.count);
            }

            if (ownerRes.isOwner) {
                const [membersRes, pendingRes] = await Promise.all([
                    GymService.getGymMembers(data.id),
                    GymService.getPendingRequests(data.id),
                ]);
                setMembers(membersRes.data || []);
                setPendingRequests(pendingRes.data || []);
            } else {
                const { data: membersRes } = await GymService.getGymMembers(data.id);
                setMembers(membersRes || []);
            }
        };
        fetchStatus();
    }, [data.id, data.isOwner]);

    const handleApprove = async (membershipId: string) => {
        const { error } = await GymService.approveMember(membershipId);
        if (!error) {
            setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
            const { data: newMembers } = await GymService.getGymMembers(data.id);
            setMembers(newMembers || []);
        }
    };

    const handleReject = async (membershipId: string) => {
        const { error } = await GymService.rejectMember(membershipId);
        if (!error) {
            setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
        }
    };

    const handleRemoveMember = async (membershipId: string) => {
        const { error } = await GymService.removeMember(membershipId);
        if (!error) {
            setMembers(prev => prev.filter(m => m.id !== membershipId));
        }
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

    const handleJoin = async () => {
        if (!user) {
            promptLogin();
            return;
        }
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        const prevStatus = membershipStatus;
        if (prevStatus === 'active') {
            Alert.alert(
                'Leave Gym',
                `Are you sure you want to leave ${data.name || 'this gym'}? You will need to request to join again.`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Leave Gym',
                        style: 'destructive',
                        onPress: async () => {
                            setMembershipStatus(null);
                            try {
                                const { error } = await GymService.leaveGym(data.id);
                                if (error) throw error;
                            } catch (err: any) {
                                setMembershipStatus(prevStatus);
                                Alert.alert('Error', err.message || 'Failed to cancel membership');
                            }
                        },
                    },
                ]
            );
            return;
        }

        if (prevStatus === 'pending') return;

        setMembershipStatus('pending');
        try {
            const { error } = await GymService.requestToJoin(data.id);
            if (error) throw error;
        } catch (err: any) {
            setMembershipStatus(prevStatus);
            Alert.alert('Error', err.message || 'Failed to request membership');
        }
    };

    // Selecting a plan expresses join intent; never triggers the leave flow
    // and is a no-op for existing members.
    const handleSelectPlan = () => {
        if (!user) {
            promptLogin();
            return;
        }
        if (membershipStatus === 'active' || membershipStatus === 'pending') return;
        handleJoin();
    };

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
                        onAddPhoto={handleEditGym}
                    />
                );
            case 'Plans':
                return (
                    <PlansTab
                        gymId={data.id}
                        isOwner={isOwner}
                        initialPlans={data.pricing || []}
                        onSelectPlan={() => handleSelectPlan()}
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
                        reviews={data.reviews || []}
                        rating={data.rating}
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
        <View style={[styles.mainWrapper, { backgroundColor }]}>
            <ScrollView
                style={styles.container}
                contentContainerStyle={{ paddingBottom: 32 }}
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
                <GymInfoCard
                    name={data.name}
                    location={data.location || ''}
                    rating={data.rating}
                    logoUrl={data.logoUrl || ''}
                    hours={data.access}
                    isVerified={data.isVerified}
                    phone={contact.phone}
                    email={contact.email}
                    website={contact.website}
                    onPressLocation={handleOpenMap}
                    onPressCall={handleCall}
                    onPressEmail={handleEmail}
                    onPressWebsite={handleWebsite}
                />

                {/* ===== TOP ACTIONS & STATS ===== */}
                <View style={styles.topActionsSection}>
                    {/* Follow & Join Action Row (Visitors) */}
                    {!isOwner && (
                        <View style={styles.primaryActionRow}>
                            <TouchableOpacity
                                onPress={handleFollow}
                                style={[
                                    styles.followBtn,
                                    {
                                        backgroundColor: isFollowing ? cardBg : primaryColor,
                                        borderColor: primaryColor,
                                    },
                                ]}
                            >
                                <IconSymbol
                                    name={isFollowing ? 'checkmark' : 'plus'}
                                    size={14}
                                    color={isFollowing ? primaryColor : backgroundColor}
                                />
                                <ThemedText
                                    style={[
                                        styles.followBtnText,
                                        { color: isFollowing ? primaryColor : backgroundColor },
                                    ]}
                                >
                                    {isFollowing ? 'Following' : 'Follow'}
                                </ThemedText>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={handleJoin}
                                disabled={membershipStatus === 'pending'}
                                style={[
                                    styles.joinBtn,
                                    {
                                        backgroundColor:
                                            membershipStatus === 'active'
                                                ? 'rgba(255,255,255,0.08)'
                                                : accentColor,
                                        borderWidth: membershipStatus === 'active' ? 1 : 0,
                                        borderColor: accentColor,
                                        opacity: membershipStatus === 'pending' ? 0.7 : 1,
                                    },
                                ]}
                            >
                                <IconSymbol
                                    name={
                                        membershipStatus === 'active'
                                            ? 'checkmark.seal.fill'
                                            : membershipStatus === 'pending'
                                                ? 'timer'
                                                : 'person.badge.plus'
                                    }
                                    size={15}
                                    color={membershipStatus === 'active' ? accentColor : '#FFFFFF'}
                                />
                                <ThemedText
                                    style={[
                                        styles.joinBtnText,
                                        {
                                            color: membershipStatus === 'active' ? accentColor : '#FFFFFF',
                                        },
                                    ]}
                                >
                                    {membershipStatus === 'active'
                                        ? 'Active Member'
                                        : membershipStatus === 'pending'
                                            ? 'Request Pending'
                                            : membershipStatus === 'rejected'
                                                ? 'Reapply to Join'
                                                : 'Request to Join'}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Quick Stats */}
                    <View style={styles.statsContainer}>

                        <QuickStat
                            label="Followers"
                            value={followerCount}
                            icon="heart"
                            cardBg={cardBg}
                            border={border}
                            primaryColor={primaryColor}
                        />

                        <QuickStat
                            label="Members"
                            value={members.length || data.members?.length || 0}
                            icon="figure.run"
                            cardBg={cardBg}
                            border={border}
                            primaryColor={primaryColor}
                        />

                        <QuickStat
                            label="Coaches"
                            value={data.trainers?.length || 0}
                            icon="person.2.fill"
                            cardBg={cardBg}
                            border={border}
                            primaryColor={primaryColor}
                        />
                    </View>

                    {/* About snippet */}
                    {data.about ? (
                        <View style={[styles.aboutCard, { backgroundColor: cardBg, borderColor: border }]}>
                            <ThemedText style={styles.aboutTitle}>About</ThemedText>
                            <ThemedText style={[styles.aboutText, { color: secondaryText }]}>
                                {data.about}
                            </ThemedText>
                        </View>
                    ) : null}
                </View>

                {/* ===== 4-TAB SEGMENTED BAR ===== */}
                <View style={styles.tabBarWrapper}>
                    <View style={[styles.segmentedTabBar, { backgroundColor: cardBg, borderColor: border }]}>
                        {TABS.map(tab => {
                            const isActive = activeTab === tab;
                            return (
                                <Pressable
                                    key={tab}
                                    onPress={() => handleTabChange(tab)}
                                    style={[
                                        styles.tabButton,
                                        {
                                            backgroundColor: isActive ? primaryColor : 'transparent',
                                        },
                                    ]}
                                >
                                    <ThemedText
                                        style={[
                                            styles.tabButtonText,
                                            {
                                                color: isActive ? backgroundColor : secondaryText,
                                                fontWeight: isActive ? '800' : '600',
                                            },
                                        ]}
                                    >
                                        {tab}
                                    </ThemedText>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* ===== TAB CONTENT ===== */}
                {renderTabContent()}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainWrapper: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    ownerBadgeRow: {
        marginHorizontal: 16,
        marginTop: 14,
        padding: 12,
        borderRadius: 14,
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
    topActionsSection: {
        paddingHorizontal: 16,
        marginTop: 12,
        gap: 12,
    },
    primaryActionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    followBtn: {
        flex: 1,
        height: 42,
        borderRadius: 12,
        borderWidth: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    followBtnText: {
        fontSize: 13,
        fontWeight: '700',
    },
    joinBtn: {
        flex: 1.4,
        height: 42,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    joinBtnText: {
        fontSize: 13,
        fontWeight: '700',
    },
    statsContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    statItem: {
        flex: 1,
        flexDirection: 'column',
        alignItems: 'center',
        padding: 10,
        borderRadius: 12,
        borderWidth: 1,
    },
    statIconContainer: {
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statTextContainer: {
        flex: 1,
        flexDirection: 'row',
        gap: 8,
    },
    statValue: {
        fontSize: 14,
        fontWeight: '800',
    },
    statLabel: {
        fontSize: 10,
        opacity: 0.7,
        fontWeight: '600',
    },
    aboutCard: {
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        gap: 6,
    },
    aboutTitle: {
        fontSize: 13,
        fontWeight: '700',
    },
    aboutText: {
        fontSize: 12,
        lineHeight: 18,
    },
    tabBarWrapper: {
        paddingHorizontal: 16,
        marginVertical: 14,
    },
    segmentedTabBar: {
        flexDirection: 'row',
        padding: 4,
        borderRadius: 14,
        borderWidth: 1,
    },
    tabButton: {
        flex: 1,
        paddingVertical: 9,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabButtonText: {
        fontSize: 13,
    },
});
