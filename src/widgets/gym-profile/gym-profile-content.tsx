import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { GymProfile } from '@/types';
import { CommunityTab, type CommunitySubTab } from '@/widgets/gym-profile/community-tab';
import { FacilitiesTab } from '@/widgets/gym-profile/facilities-tab';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { OverviewTab } from '@/widgets/gym-profile/overview-tab';
import { PlansTab } from '@/widgets/gym-profile/plans-tab';
import { PostGrid } from '@/widgets/shared/post-grid';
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
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


const TABS = ['Overview', 'Plans', 'Facilities', 'Community', 'Posts'] as const;
const PROFILE_GUTTER = 16;
type Tab = (typeof TABS)[number];



interface GymProfileContentProps {
    data: GymProfile & { isVerified?: boolean; isOwner?: boolean };
}

export function GymProfileContent({ data }: GymProfileContentProps) {

    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<Tab>('Overview');
    const [communityEntry, setCommunityEntry] = useState<CommunitySubTab>('People');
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
    const tabBarBg = useThemeColor({}, 'badgeBg');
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
        if (error) throw error;
        setPendingRequests(prev => prev.filter(r => r.id !== membershipId));
        const { data: newMembers, error: refreshError } = await GymService.getGymMembers(data.id);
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
        setMembers(prev => prev.filter(m => m.id !== membershipId));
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
                'Unsubscribe',
                `Unsubscribe from ${data.name || 'this gym'}? You can request to subscribe again.`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Unsubscribe',
                        style: 'destructive',
                        onPress: async () => {
                            setMembershipStatus(null);
                            try {
                                const { error } = await GymService.leaveGym(data.id);
                                if (error) throw error;
                            } catch (err: any) {
                                setMembershipStatus(prevStatus);
                                Alert.alert('Error', err.message || 'Could not unsubscribe');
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
            Alert.alert('Error', err.message || 'Could not request a subscription');
        }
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

    const handleTabChange = (tab: Tab, communitySubTab: CommunitySubTab = 'People') => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        if (tab === 'Community') setCommunityEntry(communitySubTab);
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
                        onOpenReviews={() => handleTabChange('Community', 'Reviews')}
                        onAddPhoto={handleEditGym}
                    />
                );
            case 'Posts':
                return (
                    <View style={styles.postsWrapper}>
                        <PostGrid gymId={data.id} />
                    </View>
                );
            case 'Plans':
                return (

                    <PlansTab
                        gymId={data.id}
                        isOwner={isOwner}
                        initialPlans={data.pricing || []}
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
                        initialSubTab={communityEntry}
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

    const isDark = useColorScheme() === 'dark';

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
                            members: isOwner ? members.length : members.length || data.members?.length || 0,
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
                        membershipStatus={membershipStatus}
                        onPressJoin={handleJoin}
                    />

                </View>

                <View style={{ backgroundColor }}>
                    <View style={[styles.contentInner, styles.tabBarWrapper]}>

                        <View
                            style={[
                                styles.segmentedTabBar,
                                { backgroundColor: tabBarBg },
                            ]}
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
                                        style={[
                                            styles.tabButton,
                                            {
                                                backgroundColor: isActive ? primaryColor : 'transparent',
                                            },
                                        ]}
                                    >
                                        <ThemedText
                                            numberOfLines={1}
                                            adjustsFontSizeToFit
                                            minimumFontScale={0.85}
                                            style={[
                                                styles.tabButtonText,
                                                {
                                                    color: isActive
                                                        ? (isDark ? '#000000' : '#FFFFFF')
                                                        : secondaryText,
                                                },
                                            ]}
                                        >
                                            {tab}
                                        </ThemedText>
                                        {requests > 0 && (
                                            <View style={[styles.requestBadge, { borderColor: tabBarBg }]}>
                                                <ThemedText style={styles.requestBadgeText}>{requests > 99 ? '99+' : requests}</ThemedText>
                                            </View>
                                        )}
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                </View>

                <View style={[styles.contentInner, activeTab !== 'Posts' && styles.tabContentGutter]}>
                    {renderTabContent()}
                </View>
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
        paddingVertical: 12,
    },
    tabContentGutter: {
        paddingHorizontal: PROFILE_GUTTER,
    },
    segmentedTabBar: {
        flexDirection: 'row',
        padding: 4,
        gap: 4,
        borderRadius: 16,
    },
    tabButton: {
        flex: 1,
        minWidth: 0,
        minHeight: 44,
        paddingVertical: 6,
        paddingHorizontal: 2,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabButtonText: {
        width: '100%',
        textAlign: 'center',
        fontSize: 11.5,
        fontWeight: '700',
    },
    requestBadge: {
        position: 'absolute',
        top: -7,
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
});


