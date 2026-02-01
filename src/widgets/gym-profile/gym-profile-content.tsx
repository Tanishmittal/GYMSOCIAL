import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymProfile } from '@/types';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { PhotoGallery } from '@/widgets/gym-profile/photo-gallery';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const TABS = ['Facilities', 'Gallery', 'People', 'FAQ', 'Reviews'] as const;
type Tab = typeof TABS[number];

interface GymProfileContentProps {
    data: GymProfile;
}

export function GymProfileContent({ data }: GymProfileContentProps) {
    const [activeTab, setActiveTab] = useState<Tab>('Facilities');
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const router = useRouter();

    const contact = (data as any).contact || {};

    const handleCall = () => contact.phone && Linking.openURL(`tel:${contact.phone}`);
    const handleEmail = () => contact.email && Linking.openURL(`mailto:${contact.email}`);
    const handleWebsite = () => contact.website && Linking.openURL(contact.website);

    const Pill = ({ text }: { text: string }) => (
        <View style={[styles.pill, { backgroundColor: cardBg, borderColor }]}>
            <ThemedText style={styles.pillText}>{text}</ThemedText>
        </View>
    );

    const SectionTitle = ({ title }: { title: string }) => (
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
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
                                <View key={faq.id || i} style={[styles.faqCard, { backgroundColor: cardBg, borderColor }]}>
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
                            {/* Owner */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Owner</ThemedText>
                                <View style={styles.peopleGrid}>
                                    <View style={{ alignItems: 'center', width: 70 }}>
                                        <View style={[styles.peopleAvatar, { backgroundColor: cardBg, borderColor }]}>
                                            <IconSymbol name="person.fill" size={24} color={secondaryText} />
                                        </View>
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
                                                <View style={[styles.peopleAvatar, { backgroundColor: cardBg, borderColor }]}>
                                                    <IconSymbol name="person.fill" size={24} color={secondaryText} />
                                                </View>
                                                <ThemedText numberOfLines={1} style={styles.peopleName}>{typeof t === 'string' ? t : t.name}</ThemedText>
                                            </View>
                                        ))}
                                    </View>
                                ) : (
                                    <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No trainers listed.</ThemedText>
                                )}
                            </View>

                            {/* Members */}
                            <View>
                                <ThemedText style={styles.categoryTitle}>Community Members</ThemedText>
                                {data.members && data.members.length > 0 ? (
                                    <>
                                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>
                                            {data.members.length} active member{data.members.length !== 1 ? 's' : ''}
                                        </ThemedText>
                                        <View style={[styles.peopleGrid, { marginTop: 12 }]}>
                                            {data.members.slice(0, 6).map((member: any, i: number) => (
                                                <View key={i} style={[styles.peopleAvatar, { backgroundColor: cardBg, borderColor, width: 40, height: 40, borderRadius: 20 }]}>
                                                    {member.avatar ? (
                                                        <IconSymbol name="person.fill" size={18} color={secondaryText} />
                                                    ) : (
                                                        <IconSymbol name="person.fill" size={18} color={secondaryText} />
                                                    )}
                                                </View>
                                            ))}
                                            {data.members.length > 6 && (
                                                <View style={[styles.peopleAvatar, { backgroundColor: primaryColor + '20', borderColor: primaryColor, width: 40, height: 40, borderRadius: 20 }]}>
                                                    <ThemedText style={{ color: primaryColor, fontSize: 10, fontWeight: 'bold' }}>+{data.members.length - 6}</ThemedText>
                                                </View>
                                            )}
                                        </View>
                                    </>
                                ) : (
                                    <View style={{ padding: 16, borderRadius: 12, borderWidth: 1, borderColor, borderStyle: 'dashed', alignItems: 'center' }}>
                                        <ThemedText style={{ color: secondaryText, fontSize: 13 }}>Be the first to join this community!</ThemedText>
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
            <GymHeader imageUrl={data.headerUrl} />
            <GymInfoCard name={data.name} location={data.location} rating={data.rating} logoUrl={data.logoUrl} />

            {/* ===== ABOUT ===== */}
            <View style={styles.section}>
                <SectionTitle title="About" />
                <ThemedText style={styles.aboutText}>{data.about || "No description provided."}</ThemedText>
            </View>

            {/* ===== CONTACT ===== */}
            {(contact.phone || contact.email || contact.website) && (
                <View style={[styles.contactRow, { borderTopColor: borderColor, borderBottomColor: borderColor }]}>
                    {contact.phone && (
                        <TouchableOpacity onPress={handleCall} style={styles.contactButton}>
                            <IconSymbol name="phone.fill" size={18} color={primaryColor} />
                            <ThemedText style={[styles.contactLabel, { color: primaryColor }]}>Call</ThemedText>
                        </TouchableOpacity>
                    )}
                    {contact.email && (
                        <TouchableOpacity onPress={handleEmail} style={styles.contactButton}>
                            <IconSymbol name="envelope.fill" size={18} color={primaryColor} />
                            <ThemedText style={[styles.contactLabel, { color: primaryColor }]}>Email</ThemedText>
                        </TouchableOpacity>
                    )}
                    {contact.website && (
                        <TouchableOpacity onPress={handleWebsite} style={styles.contactButton}>
                            <IconSymbol name="globe" size={18} color={primaryColor} />
                            <ThemedText style={[styles.contactLabel, { color: primaryColor }]}>Website</ThemedText>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* ===== MEMBERSHIP PLANS ===== */}
            {data.pricing && data.pricing.length > 0 && (
                <View style={styles.section}>
                    <SectionTitle title="Membership Plans" />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                        {data.pricing.map((plan: any, i: number) => (
                            <View key={plan.id || i} style={[styles.planCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={styles.planTitle}>{plan.title || 'Plan'}</ThemedText>
                                <ThemedText style={styles.planPrice}>{plan.price}</ThemedText>
                                <ThemedText style={{ color: secondaryText, fontSize: 12 }}>/{plan.period || 'month'}</ThemedText>
                            </View>
                        ))}
                    </ScrollView>
                </View>
            )}



            {/* ===== TAB BAR ===== */}
            <View style={[styles.tabBar, { borderBottomColor: borderColor }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {TABS.map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            onPress={() => setActiveTab(tab)}
                            style={[styles.tabItem, activeTab === tab && { borderBottomColor: primaryColor, borderBottomWidth: 2 }]}
                        >
                            <ThemedText style={[styles.tabLabel, { color: activeTab === tab ? primaryColor : secondaryText }, activeTab === tab && { fontWeight: 'bold' }]}>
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
    section: { marginTop: 24, paddingHorizontal: 20 },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
    aboutText: { fontSize: 14, color: '#667085', lineHeight: 22 },
    contactRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingVertical: 16,
        marginTop: 20,
        marginHorizontal: 20,
        borderTopWidth: 1,
        borderBottomWidth: 1,
    },
    contactButton: { alignItems: 'center', gap: 4 },
    contactLabel: { fontSize: 12, fontWeight: '600' },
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
        marginBottom: 6,
    },
    peopleName: { fontSize: 11, textAlign: 'center' },
    peopleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
    categoryTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 12 },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 24,
        borderBottomWidth: 1,
    },
    tabItem: {
        paddingVertical: 12,
        marginRight: 20,
    },
    tabLabel: {
        fontSize: 14,
        fontWeight: '500',
    },
    tabContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        minHeight: 200,
    },
    faqCard: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 10,
    },
    faqQuestion: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
    faqAnswer: { fontSize: 13, lineHeight: 20 },
});
