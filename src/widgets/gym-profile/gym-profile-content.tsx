import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { GymProfile } from '@/types';
import { FacilitiesTab } from '@/widgets/gym-profile/facilities-tab';
import { FaqTab } from '@/widgets/gym-profile/faq-tab';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { PeopleTab } from '@/widgets/gym-profile/people-tab';
import { PhotoGallery } from '@/widgets/gym-profile/photo-gallery';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { ScheduleTab } from '@/widgets/gym-profile/schedule-tab';
import { PostGrid } from '@/widgets/shared/post-grid';
import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const TABS = ['Facilities', 'Schedule', 'Posts', 'Gallery', 'People', 'FAQ', 'Reviews'] as const;
type Tab = typeof TABS[number];

interface GymProfileContentProps {
    data: GymProfile;
}

export function GymProfileContent({ data }: GymProfileContentProps) {
    const [activeTab, setActiveTab] = useState<Tab>('Facilities');
    const [isFollowing, setIsFollowing] = useState(false);
    const [membershipStatus, setMembershipStatus] = useState<string | null>(null);
    const [isOwner, setIsOwner] = useState(false);
    const [members, setMembers] = useState<any[]>([]);
    const [pendingRequests, setPendingRequests] = useState<any[]>([]);

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // Fetch follow/membership status on mount
    useEffect(() => {
        const fetchStatus = async () => {
            const [followRes, memberRes, ownerRes] = await Promise.all([
                GymService.isFollowingGym(data.id),
                GymService.getMembershipStatus(data.id),
                GymService.isGymOwner(data.id)
            ]);
            setIsFollowing(followRes.isFollowing);
            setMembershipStatus(memberRes.status);
            setIsOwner(ownerRes.isOwner);

            if (ownerRes.isOwner) {
                const [membersRes, pendingRes] = await Promise.all([
                    GymService.getGymMembers(data.id),
                    GymService.getPendingRequests(data.id)
                ]);
                setMembers(membersRes.data || []);
                setPendingRequests(pendingRes.data || []);
            } else {
                const { data: membersRes } = await GymService.getGymMembers(data.id);
                setMembers(membersRes || []);
            }
        };
        fetchStatus();
    }, [data.id]);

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

    const handleFollow = async () => {
        if (isFollowing) {
            await GymService.unfollowGym(data.id);
            setIsFollowing(false);
        } else {
            await GymService.followGym(data.id);
            setIsFollowing(true);
        }
    };

    const handleJoin = async () => {
        if (membershipStatus === 'active') {
            await GymService.leaveGym(data.id);
            setMembershipStatus(null);
        } else if (!membershipStatus) {
            await GymService.requestToJoin(data.id);
            setMembershipStatus('pending');
        }
    };

    const contact = (data as any).contact || {};
    const handleCall = () => contact.phone && Linking.openURL(`tel:${contact.phone}`);
    const handleEmail = () => contact.email && Linking.openURL(`mailto:${contact.email}`);
    const handleWebsite = () => contact.website && Linking.openURL(contact.website);

    const QuickStat = ({ label, value, icon }: { label: string; value: string | number; icon: string }) => (
        <View style={[styles.statItem, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={[styles.statIconContainer, { backgroundColor: primaryColor + '10' }]}>
                <IconSymbol name={icon as any} size={20} color={primaryColor} />
            </View>
            <View style={styles.statTextContainer}>
                <ThemedText style={styles.statValue}>{value}</ThemedText>
                <ThemedText style={styles.statLabel}>{label}</ThemedText>
            </View>
        </View>
    );

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Facilities':
                return (
                    <FacilitiesTab
                        gymId={data.id}
                        isOwner={isOwner}
                        initialAmenities={data.amenities || []}
                        initialEquipment={data.equipment || []}
                        initialPlans={data.pricing || []}
                    />
                );
            case 'Schedule':
                return <ScheduleTab gymId={data.id} isOwner={isOwner} />;
            case 'Posts':
                return (
                    <View style={styles.tabContent}>
                        <PostGrid gymId={data.id} />
                    </View>
                );
            case 'Gallery':
                return (
                    <View style={styles.tabContent}>
                        {data.gallery && data.gallery.length > 0 ? (
                            <PhotoGallery images={data.gallery} />
                        ) : (
                            <ThemedText style={{ color: secondaryText }}>No photos yet.</ThemedText>
                        )}
                    </View>
                );
            case 'People':
                return (
                    <PeopleTab
                        gymId={data.id}
                        isOwner={isOwner}
                        owner={data.owner}
                        initialTrainers={data.trainers || []}
                        members={members}
                        pendingRequests={pendingRequests}
                        onApproveRequest={handleApprove}
                        onRejectRequest={handleReject}
                        onRemoveMember={handleRemoveMember}
                    />
                );
            case 'FAQ':
                return <FaqTab gymId={data.id} isOwner={isOwner} initialFaqs={data.faqs || []} />;
            case 'Reviews':
                return (
                    <View style={styles.tabContent}>
                        <ReviewsSection
                            gymId={data.id}
                            reviews={data.reviews || []}
                            averageRating={data.rating}
                            totalReviews={data.reviews ? data.reviews.length : 0}
                        />
                    </View>
                );
            default:
                return null;
        }
    };

    return (
        <ScrollView style={[styles.container, { backgroundColor }]} showsVerticalScrollIndicator={false}>
            {/* ===== HERO ===== */}
            <GymHeader imageUrl={data.headerUrl || ''} />
            <GymInfoCard
                name={data.name}
                location={data.location || ''}
                rating={data.rating}
                logoUrl={data.logoUrl || ''}
            />

            {/* ===== FOLLOW / JOIN BUTTONS ===== */}
            {!isOwner && (
                <View style={styles.followJoinRow}>
                    <TouchableOpacity
                        onPress={handleFollow}
                        style={[
                            styles.followButton,
                            { backgroundColor: isFollowing ? cardBg : primaryColor, borderColor: primaryColor }
                        ]}
                    >
                        <IconSymbol name={isFollowing ? "checkmark" : "plus"} size={16} color={isFollowing ? primaryColor : '#FFFFFF'} />
                        <ThemedText style={[styles.followButtonText, { color: isFollowing ? primaryColor : '#FFFFFF' }]}>
                            {isFollowing ? 'Following' : 'Follow'}
                        </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleJoin}
                        disabled={membershipStatus === 'pending'}
                        style={[
                            styles.joinButton,
                            {
                                backgroundColor: membershipStatus === 'active' ? cardBg : accentColor,
                                borderColor: accentColor,
                                opacity: membershipStatus === 'pending' ? 0.6 : 1
                            }
                        ]}
                    >
                        <IconSymbol
                            name={membershipStatus === 'active' ? "person.badge.minus" : membershipStatus === 'pending' ? "clock" : "person.badge.plus"}
                            size={16}
                            color={membershipStatus === 'active' ? accentColor : '#FFFFFF'}
                        />
                        <ThemedText style={[styles.joinButtonText, { color: membershipStatus === 'active' ? accentColor : '#FFFFFF' }]}>
                            {membershipStatus === 'active' ? 'Member' : membershipStatus === 'pending' ? 'Requested' : 'Request to Join'}
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            )}

            {/* ===== ACTIONS ===== */}
            <View style={styles.actionRow}>
                {!!contact.phone && (
                    <TouchableOpacity onPress={handleCall} style={[styles.actionButton, { backgroundColor: cardBg, borderColor: border }]}>
                        <IconSymbol name="phone.fill" size={20} color={primaryColor} />
                        <ThemedText style={styles.actionLabel}>Call</ThemedText>
                    </TouchableOpacity>
                )}
                {!!contact.email && (
                    <TouchableOpacity onPress={handleEmail} style={[styles.actionButton, { backgroundColor: cardBg, borderColor: border }]}>
                        <IconSymbol name="envelope.fill" size={20} color={primaryColor} />
                        <ThemedText style={styles.actionLabel}>Email</ThemedText>
                    </TouchableOpacity>
                )}
                {!!contact.website && (
                    <TouchableOpacity onPress={handleWebsite} style={[styles.actionButton, { backgroundColor: cardBg, borderColor: border }]}>
                        <IconSymbol name="globe" size={20} color={primaryColor} />
                        <ThemedText style={styles.actionLabel}>Website</ThemedText>
                    </TouchableOpacity>
                )}
            </View>

            {/* ===== QUICK STATS ===== */}
            <View style={styles.statsContainer}>
                <QuickStat
                    label="Trainers"
                    value={data.trainers?.length || 0}
                    icon="person.2.fill"
                />
                <QuickStat
                    label="Members"
                    value={members.length || data.members?.length || 0}
                    icon="person.3.fill"
                />
                <QuickStat
                    label="Plans"
                    value={data.pricing?.length || 0}
                    icon="creditcard.fill"
                />
            </View>

            {/* ===== ABOUT ===== */}
            <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>About</ThemedText>
                <ThemedText style={styles.aboutText}>{data.about || "No description provided."}</ThemedText>
            </View>

            {/* ===== TAB BAR ===== */}
            <View style={styles.tabBarContainer}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabBarScroll}
                >
                    {TABS.map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            onPress={() => setActiveTab(tab)}
                            style={[
                                styles.tabButton,
                                activeTab === tab && { borderBottomColor: accentColor, borderBottomWidth: 2 }
                            ]}
                        >
                            <ThemedText style={[
                                styles.tabText,
                                { color: activeTab === tab ? accentColor : secondaryText }
                            ]}>
                                {tab}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* ===== TAB CONTENT ===== */}
            {renderTabContent()}

            <View style={{ height: 100 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    section: { marginTop: 28, paddingHorizontal: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 14 },
    aboutText: { fontSize: 14, color: '#667085', lineHeight: 22 },
    statsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginTop: 24,
    },
    actionRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginTop: 16,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
    },
    actionLabel: {
        fontSize: 14,
        fontWeight: '600',
    },
    statItem: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    statIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statTextContainer: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: -0.5,
    },
    statLabel: {
        fontSize: 11,
        color: '#667085',
        fontWeight: '600',
        textTransform: 'uppercase',
        marginTop: 2,
    },
    tabBarContainer: {
        marginTop: 24,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(150, 150, 150, 0.1)',
    },
    tabBarScroll: {
        paddingHorizontal: 12,
    },
    tabButton: {
        paddingVertical: 12,
        paddingHorizontal: 12,
        marginRight: 8,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
    },
    tabContent: {
        paddingTop: 24,
        minHeight: 250,
        marginHorizontal: 12,
    },
    followJoinRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginTop: 16,
    },
    followButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        gap: 6,
    },
    followButtonText: {
        fontSize: 14,
        fontWeight: '600',
    },
    joinButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1.5,
        gap: 6,
    },
    joinButtonText: {
        fontSize: 14,
        fontWeight: '600',
    },
});
