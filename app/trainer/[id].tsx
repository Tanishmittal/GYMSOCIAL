import { ProfileHeader } from '@/components/headers/profile-header';
import { ProfileInfo } from '@/components/profile/profile-info';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Mock Data for Trainers
const MOCK_TRAINER = {
    id: 't1',
    name: 'Marcus "The Hulk" Reid',
    username: '@marcus_iron',
    avatar: 'https://images.unsplash.com/photo-1541534741688-6078c65b5a33?w=400',
    title: 'Elite Strength & Conditioning Coach',
    bio: '15+ years of experience transforming physiques. NASM certified. Powerlifting record holder. Passionate about helping you break through plateaus.',
    followers: '128k',
    following: '1.4k',
    isVerified: true,
    specialties: ['Hypertrophy', 'Raw Powerlifting', 'Body Recomp'],
    certifications: ['NASM-CPT', 'CSCS', 'Precision Nutrition L1'],
    rating: 4.9,
    reviewCount: 342
};

export default function TrainerProfileScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const accentColor = useThemeColor({}, 'accent');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');

    const [activeTab, setActiveTab] = useState('Overview');

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <ProfileHeader username={MOCK_TRAINER.username} />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <ProfileInfo
                    user={MOCK_TRAINER}
                    isOwner={false}
                    onFollow={() => console.log('Follow Trainer', id)}
                />

                <View style={styles.trainerMetaRow}>
                    <View style={styles.metaBadge}>
                        <IconSymbol name="star.fill" size={16} color="#FDB022" />
                        <ThemedText style={styles.metaBadgeText}>{MOCK_TRAINER.rating} ({MOCK_TRAINER.reviewCount})</ThemedText>
                    </View>
                    <View style={styles.metaBadge}>
                        <IconSymbol name="checkmark.seal.fill" size={16} color={accentColor} />
                        <ThemedText style={styles.metaBadgeText}>Verified Pro</ThemedText>
                    </View>
                </View>

                {/* Trainer Specific Sections */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>Specialties</ThemedText>
                    <View style={styles.tagContainer}>
                        {MOCK_TRAINER.specialties.map((s) => (
                            <View key={s} style={[styles.tag, { backgroundColor: badgeBg }]}>
                                <ThemedText style={[styles.tagText, { color: badgeText }]}>{s}</ThemedText>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>Certifications</ThemedText>
                    {MOCK_TRAINER.certifications.map((cert) => (
                        <View key={cert} style={styles.certItem}>
                            <IconSymbol name="medal.fill" size={18} color={secondaryColor} />
                            <ThemedText style={styles.certText}>{cert}</ThemedText>
                        </View>
                    ))}
                </View>

                {/* Actions */}
                <View style={styles.stickyActions}>
                    <TouchableOpacity
                        style={[styles.bookButton, { backgroundColor: accentColor }]}
                        onPress={() => router.push({ pathname: '/book-gym', params: { trainer: id as string } })}
                    >
                        <ThemedText style={styles.bookButtonText}>Book Consultation</ThemedText>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    trainerMetaRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginBottom: 20,
    },
    metaBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
    },
    metaBadgeText: {
        fontSize: 13,
        fontWeight: '600',
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tag: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
    },
    tagText: {
        fontSize: 13,
        fontWeight: '600',
    },
    certItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    certText: {
        fontSize: 14,
        fontWeight: '500',
    },
    stickyActions: {
        padding: 20,
        marginTop: 10,
    },
    bookButton: {
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    bookButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    }
});
