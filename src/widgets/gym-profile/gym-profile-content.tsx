import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { GymService } from '@/services/gym.service';
import { GymProfile } from '@/types';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { PhotoGallery } from '@/widgets/gym-profile/photo-gallery';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { PostGrid } from '@/widgets/shared/post-grid';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const TABS = ['Facilities', 'Posts', 'Gallery', 'People', 'FAQ', 'Reviews'] as const;
type Tab = typeof TABS[number];

interface GymProfileContentProps {
    data: GymProfile;
}

export function GymProfileContent({ data }: GymProfileContentProps) {
    const [activeTab, setActiveTab] = useState<Tab>('Facilities');
    const [isFollowing, setIsFollowing] = useState(false);
    const [membershipStatus, setMembershipStatus] = useState<string | null>(null);
    const [followerCount, setFollowerCount] = useState(0);
    const [isOwner, setIsOwner] = useState(false);
    const [members, setMembers] = useState<any[]>([]);
    const [pendingRequests, setPendingRequests] = useState<any[]>([]);
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const errorColor = '#F04438';
    const router = useRouter();
    const { user } = useAuth();

    // Fetch follow/membership status on mount
    useEffect(() => {
        const fetchStatus = async () => {
            const [followRes, memberRes, countRes, ownerRes] = await Promise.all([
                GymService.isFollowingGym(data.id),
                GymService.getMembershipStatus(data.id),
                GymService.getFollowerCount(data.id),
                GymService.isGymOwner(data.id)
            ]);
            setIsFollowing(followRes.isFollowing);
            setMembershipStatus(memberRes.status);
            setFollowerCount(countRes.count);
            setIsOwner(ownerRes.isOwner);

            // Fetch members/requests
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
            setFollowerCount(prev => prev - 1);
        } else {
            await GymService.followGym(data.id);
            setIsFollowing(true);
            setFollowerCount(prev => prev + 1);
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

    const Pill = ({ text }: { text: string }) => (
        <View style={[styles.pill, { backgroundColor: cardBg, borderColor: border }]}>
            <ThemedText style={styles.pillText}>{text}</ThemedText>
        </View>
    );

    const SectionTitle = ({ title }: { title: string }) => (
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
    );

    const QuickStat = ({ label, value, icon }: { label: string, value: string | number, icon: string }) => (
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
                    <View style={styles.tabContent}>
                        <View style={{ gap: 24 }}>
                            {/* Amenities */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Amenities</ThemedText>
                                {data.amenities && data.amenities.length > 0 ? (
                                    <View style={styles.pillGrid}>
                                        {data.amenities.map((a: any, i: number) => <Pill key={`a-${i}`} text={typeof a === 'string' ? a : a.name} />)}
                                    </View>
                                ) : (
                                    <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No amenities listed.</ThemedText>
                                )}
                            </View>

                            {/* Equipment */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Equipment</ThemedText>
                                {data.equipment && data.equipment.length > 0 ? (
                                    <View style={styles.pillGrid}>
                                        {data.equipment.map((e: any, i: number) => <Pill key={`e-${i}`} text={typeof e === 'string' ? e : e.name} />)}
                                    </View>
                                ) : (
                                    <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No equipment listed.</ThemedText>
                                )}
                            </View>
                        </View>
                    </View>
                );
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
            case 'FAQ':
                return (
                    <View style={styles.tabContent}>
                        {data.faqs && data.faqs.length > 0 ? (
                            data.faqs.map((faq: any, i: number) => (
                                <View key={faq.id || i} style={[styles.faqCard, { backgroundColor: cardBg, borderColor: border }]}>
                                    <ThemedText style={styles.faqQuestion}>{faq.question}</ThemedText>
                                    <ThemedText style={[styles.faqAnswer, { color: secondaryText }]}>{faq.answer}</ThemedText>
                                </View>
                            ))
                        ) : (
                            <ThemedText style={{ color: secondaryText }}>No FAQs available.</ThemedText>
                        )}
                    </View>
                );
            case 'People':
                return (
                    <View style={styles.tabContent}>
                        {/* Categories: Owner, Trainers, Members */}
                        <View style={{ gap: 24 }}>
                            {/* Pending Requests (Owner Only) */}
                            {isOwner && pendingRequests.length > 0 && (
                                <View>
                                    <ThemedText style={[styles.categoryTitle, { color: accentColor }]}>Pending Requests ({pendingRequests.length})</ThemedText>
                                    <View style={{ gap: 12 }}>
                                        {pendingRequests.map(req => (
                                            <View key={req.id} style={[styles.requestCard, { backgroundColor: cardBg, borderColor: border }]}>
                                                <View style={styles.requestInfo}>
                                                    <Avatar uri={req.user?.avatar_url} size={40} />
                                                    <View>
                                                        <ThemedText style={styles.requestName}>{req.user?.full_name || 'User'}</ThemedText>
                                                        <ThemedText style={styles.requestMeta}>Wants to join</ThemedText>
                                                    </View>
                                                </View>
                                                <View style={styles.requestActions}>
                                                    <TouchableOpacity
                                                        onPress={() => handleReject(req.id)}
                                                        style={[styles.smallBtn, { borderColor: border }]}
                                                    >
                                                        <IconSymbol name="xmark" size={14} color={secondaryText} />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => handleApprove(req.id)}
                                                        style={[styles.smallBtn, { backgroundColor: primaryColor, borderColor: primaryColor }]}
                                                    >
                                                        <IconSymbol name="checkmark" size={14} color="#fff" />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {/* Owner */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Owner</ThemedText>
                                <View style={styles.peopleGrid}>
                                    <View style={{ alignItems: 'center', width: 70 }}>
                                        <Avatar
                                            uri={data.owner?.avatar}
                                            size={50}
                                            style={{ marginBottom: 8 }}
                                        />
                                        <ThemedText numberOfLines={1} style={styles.peopleName}>{data.owner?.name || 'Owner'}</ThemedText>
                                    </View>
                                </View>
                            </View>

                            {/* Trainers */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Trainers</ThemedText>
                                {data.trainers && data.trainers.length > 0 ? (
                                    <View style={styles.peopleGrid}>
                                        {data.trainers.map((t: any, i: number) => (
                                            <View key={i} style={{ alignItems: 'center', width: 70 }}>
                                                <Avatar
                                                    uri={typeof t === 'string' ? undefined : t.avatar}
                                                    size={50}
                                                    style={{ marginBottom: 8 }}
                                                />
                                                <ThemedText numberOfLines={1} style={styles.peopleName}>{typeof t === 'string' ? t : t.name}</ThemedText>
                                            </View>
                                        ))}
                                    </View>
                                ) : (
                                    <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No trainers listed.</ThemedText>
                                )}
                            </View>

                            {/* Active Members */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Members ({members.length})</ThemedText>
                                {members.length > 0 ? (
                                    <View style={styles.peopleGrid}>
                                        {members.map((m: any) => (
                                            <TouchableOpacity
                                                key={m.id}
                                                style={{ alignItems: 'center', width: 70 }}
                                                onPress={() => router.push({ pathname: '/user/[id]', params: { id: m.user?.id } })}
                                            >
                                                <Avatar
                                                    uri={m.user?.avatar_url}
                                                    size={50}
                                                    style={{ marginBottom: 8 }}
                                                />
                                                <ThemedText numberOfLines={1} style={styles.peopleName}>{m.user?.full_name || 'Member'}</ThemedText>
                                                {isOwner && (
                                                    <TouchableOpacity
                                                        onPress={() => handleRemoveMember(m.id)}
                                                        style={{ marginTop: 4 }}
                                                    >
                                                        <ThemedText style={{ color: errorColor, fontSize: 10 }}>Remove</ThemedText>
                                                    </TouchableOpacity>
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                ) : (
                                    <View style={{ padding: 16, borderRadius: 12, borderWidth: 1, borderColor: border, borderStyle: 'dashed', alignItems: 'center' }}>
                                        <ThemedText style={{ color: secondaryText, fontSize: 13 }}>No members yet.</ThemedText>
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                );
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
                    value={data.members?.length || '50+'}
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
                <SectionTitle title="About" />
                <ThemedText style={styles.aboutText}>{data.about || "No description provided."}</ThemedText>
            </View>


            {/* ===== MEMBERSHIP PLANS ===== */}
            {data.pricing && data.pricing.length > 0 && (
                <View style={styles.section}>
                    <SectionTitle title="Membership Plans" />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                        {data.pricing.map((plan: any, i: number) => (
                            <View key={plan.id || i} style={[styles.planCard, { backgroundColor: cardBg, borderColor: border }]}>
                                <ThemedText style={styles.planTitle}>{plan.title || 'Plan'}</ThemedText>
                                <ThemedText style={styles.planPrice}>{plan.price}</ThemedText>
                                <ThemedText style={{ color: secondaryText, fontSize: 12 }}>/{plan.period || 'month'}</ThemedText>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}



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
    planCard: {
        paddingVertical: 20,
        paddingHorizontal: 24,
        borderRadius: 16,
        borderWidth: 1,
        minWidth: 140,
        alignItems: 'center',
    },
    planTitle: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
    planPrice: { fontSize: 24, fontWeight: 'bold' },
    pill: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        borderWidth: 1,
    },
    pillText: { fontSize: 13 },
    pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    peopleAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        marginBottom: 8,
    },
    peopleName: { fontSize: 11, textAlign: 'center', fontWeight: '500' },
    peopleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
    categoryTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 12, color: '#667085' },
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
    faqCard: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 12,
    },
    faqQuestion: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    faqAnswer: { fontSize: 13, lineHeight: 20, color: '#667085' },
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
    requestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    requestInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    requestName: {
        fontSize: 15,
        fontWeight: '600',
    },
    requestMeta: {
        fontSize: 12,
        color: '#667085',
    },
    requestActions: {
        flexDirection: 'row',
        gap: 8,
    },
    smallBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
