import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymClass, GymProfile } from '@/types';
import { AmenitiesGrid } from '@/widgets/gym-profile/amenities-grid';
import { ClassCard } from '@/widgets/gym-profile/class-card';
import { EquipmentInventory } from '@/widgets/gym-profile/equipment-inventory';
import { FAQSection } from '@/widgets/gym-profile/faq-section';
import { GymHeader } from '@/widgets/gym-profile/gym-header';
import { GymInfoCard } from '@/widgets/gym-profile/gym-info-card';
import { MembershipPricing } from '@/widgets/gym-profile/membership-pricing';
import { PhotoGallery } from '@/widgets/gym-profile/photo-gallery';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { StatsRow } from '@/widgets/gym-profile/stats-row';
import { TrainersCarousel } from '@/widgets/gym-profile/trainers-carousel';
import { UpcomingEvents } from '@/widgets/gym-profile/upcoming-events';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const TABS = ['Overview', 'Classes/Events', 'Gallery', 'Trainers', 'Reviews'];

interface GymProfileContentProps {
    data: GymProfile;
}

export function GymProfileContent({ data }: GymProfileContentProps) {
    const [activeTab, setActiveTab] = useState('Overview');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const router = useRouter();

    const handleBook = () => {
        router.push('/book-gym');
    };

    return (
        <ScrollView
            style={[styles.container, { backgroundColor }]}
            showsVerticalScrollIndicator={false}
        >
            {/* Header Static Section */}
            <GymHeader imageUrl={data.headerUrl} />
            <GymInfoCard
                name={data.name}
                location={data.location}
                rating={data.rating}
                logoUrl={data.logoUrl}
            />

            {/* About Section */}
            <View style={styles.section}>
                <ThemedText style={styles.sectionTitle}>About</ThemedText>
                <ThemedText style={styles.aboutText}>{data.about || "No description provided."}</ThemedText>
            </View>

            {/* Action Button - Only show if not previewing or if we add a preview prop later */}
            <TouchableOpacity
                onPress={handleBook}
                style={[styles.bookButton, { backgroundColor: '#101828' }]}
            >
                <ThemedText style={styles.bookButtonText}>Book a Session</ThemedText>
            </TouchableOpacity>

            <StatsRow
                followers={data.followers}
                classesCount={data.classesCount}
                access={data.access}
            />

            {/* Tab Bar */}
            <View style={[styles.tabBar, { borderBottomColor: borderColor }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {TABS.map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            onPress={() => setActiveTab(tab)}
                            style={[
                                styles.tabItem,
                                activeTab === tab && { borderBottomColor: primaryColor, borderBottomWidth: 2 }
                            ]}
                        >
                            <ThemedText style={[
                                styles.tabLabel,
                                { color: activeTab === tab ? primaryColor : secondaryText },
                                activeTab === tab && { fontWeight: 'bold' }
                            ]}>
                                {tab}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Tab Content */}
            <View style={styles.tabContent}>
                {activeTab === 'Overview' && (
                    <>
                        <MembershipPricing options={data.pricing || []} />
                        <AmenitiesGrid amenities={data.amenities || []} />
                        <EquipmentInventory equipment={data.equipment || []} />
                        <FAQSection faqs={data.faqs || []} />
                    </>
                )}

                {activeTab === 'Classes/Events' && (
                    <>
                        <View style={styles.section}>
                            <View style={styles.row}>
                                <ThemedText style={styles.sectionTitle}>Today&apos;s Classes</ThemedText>
                                <ThemedText style={[styles.seeAll, { color: primaryColor }]}>FULL SCHEDULE</ThemedText>
                            </View>
                            {(data.classes || []).map((c: GymClass, index: number) => (
                                <ClassCard key={c.id || index} classItem={c} />
                            ))}
                        </View>
                        <UpcomingEvents events={data.events || []} />
                    </>
                )}

                {activeTab === 'Gallery' && (
                    <View style={{ marginTop: 24 }}>
                        <PhotoGallery images={data.gallery || []} />
                    </View>
                )}

                {activeTab === 'Trainers' && (
                    <View style={{ marginTop: 12 }}>
                        <TrainersCarousel trainers={data.trainers || []} />
                    </View>
                )}

                {activeTab === 'Reviews' && (
                    <ReviewsSection
                        gymId={data.id}
                        reviews={data.reviews || []}
                        averageRating={data.rating}
                        totalReviews={data.reviews ? data.reviews.length : 0}
                    />
                )}
            </View>

            <View style={{ height: 100 }} />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    section: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    aboutText: {
        fontSize: 14,
        color: '#667085',
        lineHeight: 22,
    },
    bookButton: {
        marginHorizontal: 20,
        marginTop: 20,
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
    },
    bookButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginTop: 24,
        borderBottomWidth: 1,
    },
    tabItem: {
        paddingVertical: 12,
        marginRight: 12,
    },
    tabLabel: {
        fontSize: 14,
        fontWeight: '500',
    },
    tabContent: {
        minHeight: 400,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    seeAll: {
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
});
