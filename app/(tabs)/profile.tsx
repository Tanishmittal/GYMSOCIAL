import { ProfileHeader } from '@/components/headers/profile-header';
import { useNavigation } from '@/components/navigation/navigation-context';
import { AchievementBadges } from '@/components/profile/achievement-badges';
import { PersonalRecords } from '@/components/profile/personal-records';
import { ProfileInfo } from '@/components/profile/profile-info';
import { UserPostGrid } from '@/components/profile/user-post-grid';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MOCK_USER = {
    name: 'Marcus Rivera',
    username: '@marcus_lifts',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400',
    title: 'Certified Coach & Powerlifter',
    bio: 'Pushing limits every day at Iron Paradise. CPT & Nutrition Coach. Specialized in strength training and movement mechanics.',
    followers: '18.2k',
    following: '942',
    isVerified: true,
};

export default function ProfileScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const { setHideHeader } = useNavigation();

    const isLargeScreen = width >= 1024;

    // Hide the global header when this screen is active
    useEffect(() => {
        setHideHeader(true);
        return () => setHideHeader(false);
    }, [setHideHeader]);

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <ProfileHeader username={MOCK_USER.username} />


            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '5%' }
                ]}
            >
                <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
                    <TouchableOpacity
                        style={styles.listGymButton}
                        onPress={() => router.push('/create-gym')}
                    >
                        <ThemedText style={styles.listGymText}>+ List Your Gym</ThemedText>
                    </TouchableOpacity>
                </View>

                <ProfileInfo
                    user={MOCK_USER}
                    isOwner={true}
                    onEditProfile={() => router.push('/edit-profile')}
                />
                <AchievementBadges />
                <PersonalRecords />
                <UserPostGrid />
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listGymButton: {
        backgroundColor: '#101828',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    listGymText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 14,
    },
    scrollContent: {
        paddingBottom: 100,
    }
});
