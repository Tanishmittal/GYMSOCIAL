import React, { useState } from 'react';
import { StyleSheet, ScrollView, View, Platform, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { GymHeader } from '@/components/gymProfile/gym-header';
import { GymInfoCard } from '@/components/gymProfile/gym-info-card';
import { StatsRow } from '@/components/gymProfile/stats-row';
import { PhotoGallery } from '@/components/gymProfile/photo-gallery';
import { TrainersCarousel } from '@/components/gymProfile/trainers-carousel';
import { MembershipPricing } from '@/components/gymProfile/membership-pricing';
import { ClassCard } from '@/components/gymProfile/class-card';
import { AmenitiesGrid } from '@/components/gymProfile/amenities-grid';
import { EquipmentInventory } from '@/components/gymProfile/equipment-inventory';
import { UpcomingEvents } from '@/components/gymProfile/upcoming-events';
import { ReviewsSection } from '@/components/gymProfile/reviews-section';
import { FAQSection } from '@/components/gymProfile/faq-section';
import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { MainLayout } from '@/components/navigation/MainLayout';

// Mock Data
const GYM_DATA = {
    id: '1',
    name: 'Iron Peak Fitness',
    location: 'Downtown Los Angeles, CA',
    rating: 4.9,
    logoUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop',
    headerUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=80&w=1000&auto=format&fit=crop',
    followers: '12k',
    classesCount: 45,
    access: '24/7',
    about: 'Iron Peak Fitness is Los Angeles\' premier destination for elite performance. We specialize in functional strength, high-intensity conditioning, and community-driven results. Our 15,000 sq ft facility features world-class equipment and professional recovery zones.',
    gallery: [
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400',
        'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400',
        'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400',
        'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=400',
    ],
    trainers: [
        { id: '1', name: 'Sarah J.', avatar: 'https://i.pravatar.cc/150?u=sarah', specialty: 'HIIT', rating: 4.9 },
        { id: '2', name: 'Marcus V.', avatar: 'https://i.pravatar.cc/150?u=marcus', specialty: 'Strength', rating: 4.8 },
        { id: '3', name: 'Elena R.', avatar: 'https://i.pravatar.cc/150?u=elena', specialty: 'Yoga', rating: 5.0 },
    ],
    pricing: [
        { id: '1', title: 'Day Pass', price: '$15', period: 'day', features: ['All-day access', 'Locker access'] },
        { id: '2', title: 'Monthly', price: '$99', period: 'month', features: ['Unlimited classes', 'Full recovery access'], isPopular: true },
        { id: '3', title: 'Yearly', price: '$150', period: 'year', features: ['Full access', 'Guest passes', 'Nutrition plan'] },
    ],
    classes: [
        { id: '1', time: '08:00', ampm: 'AM', title: 'Zen Yoga Flow', instructor: 'Elena R.', duration: '60 min' },
        { id: '2', time: '05:30', ampm: 'PM', title: 'Power CrossFit', instructor: 'David K.', duration: '45 min' },
    ],
    amenities: [
        { id: '1', name: 'Sauna', icon: 'hot-tub' },
        { id: '2', name: 'Juice Bar', icon: 'local-bar' },
        { id: '3', name: 'Showers', icon: 'shower' },
        { id: '4', name: 'WiFi', icon: 'wifi' },
        { id: '5', name: 'Pool', icon: 'pool' },
        { id: '6', name: 'Boxing', icon: 'fitness-center' },
    ],
    equipment: [
        { id: '1', name: 'Squat Racks', count: 'x8' },
        { id: '2', name: 'Olympic Platforms', count: 'x4' },
        { id: '3', name: 'Rogue Barbells', count: 'x20' },
        { id: '4', name: 'Dumbbells', count: 'Up to 150lb' },
    ],
    events: [
        { id: '1', title: 'Olympic Lifting Workshop', date: 'SAT, OCT 12', imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=600' },
    ],
    reviews: [
        { id: '1', userName: 'Alex Rivera', userAvatar: 'https://i.pravatar.cc/150?u=alex', rating: 5, comment: 'Best gym in DTLA. The equipment is always clean and the community is super supportive.', date: '2 days ago' },
    ],
    faqs: [
        { id: '1', question: 'Is there free parking?', answer: 'Yes, we have a dedicated parking structure for members with 2 hours of validation.' },
        { id: '2', question: 'Do you provide towels?', answer: 'Complimentary sweat and shower towels are provided to all members and day pass holders.' },
    ]
};

const TABS = ['Overview', 'Classes/Events', 'Gallery', 'Trainers', 'Reviews'];

export default function GymProfileScreen() {
    const { id } = useLocalSearchParams();
    const [activeTab, setActiveTab] = useState('Overview');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <MainLayout hideHeaderOnMobile={true}>
            <ScrollView
                style={[styles.container, { backgroundColor }]}
                showsVerticalScrollIndicator={false}
            >
                {/* Header Static Section */}
                <GymHeader imageUrl={GYM_DATA.headerUrl} />
                <GymInfoCard
                    name={GYM_DATA.name}
                    location={GYM_DATA.location}
                    rating={GYM_DATA.rating}
                    logoUrl={GYM_DATA.logoUrl}
                />

                {/* About Section - Moved outside TabView as requested */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>About</ThemedText>
                    <ThemedText style={styles.aboutText}>{GYM_DATA.about}</ThemedText>
                </View>

                <TouchableOpacity style={[styles.bookButton, { backgroundColor: '#101828' }]}>
                    <ThemedText style={styles.bookButtonText}>Book a Session</ThemedText>
                </TouchableOpacity>

                <StatsRow
                    followers={GYM_DATA.followers}
                    classesCount={GYM_DATA.classesCount}
                    access={GYM_DATA.access}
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
                            <MembershipPricing options={GYM_DATA.pricing as any} />
                            <AmenitiesGrid amenities={GYM_DATA.amenities as any} />
                            <EquipmentInventory equipment={GYM_DATA.equipment} />
                            <FAQSection faqs={GYM_DATA.faqs} />
                        </>
                    )}

                    {activeTab === 'Classes/Events' && (
                        <>
                            <View style={styles.section}>
                                <View style={styles.row}>
                                    <ThemedText style={styles.sectionTitle}>Today's Classes</ThemedText>
                                    <ThemedText style={[styles.seeAll, { color: primaryColor }]}>FULL SCHEDULE</ThemedText>
                                </View>
                                {GYM_DATA.classes.map(c => (
                                    <ClassCard key={c.id} classItem={c} />
                                ))}
                            </View>
                            <UpcomingEvents events={GYM_DATA.events} />
                        </>
                    )}

                    {activeTab === 'Gallery' && (
                        <View style={{ marginTop: 24 }}>
                            <PhotoGallery images={GYM_DATA.gallery} />
                            {/* We could potentially show a grid here instead of a carousel for the gallery tab */}
                        </View>
                    )}

                    {activeTab === 'Trainers' && (
                        <View style={{ marginTop: 12 }}>
                            <TrainersCarousel trainers={GYM_DATA.trainers as any} />
                        </View>
                    )}

                    {activeTab === 'Reviews' && (
                        <ReviewsSection
                            reviews={GYM_DATA.reviews}
                            averageRating={GYM_DATA.rating}
                            totalReviews={124}
                        />
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>
        </MainLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
