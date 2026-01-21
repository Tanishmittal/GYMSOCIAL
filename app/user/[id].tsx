import { ProfileHeader } from '@/components/headers/profile-header';
import { AchievementBadges } from '@/components/profile/achievement-badges';
import { PersonalRecords } from '@/components/profile/personal-records';
import { ProfileInfo } from '@/components/profile/profile-info';
import { UserPostGrid } from '@/components/profile/user-post-grid';
import { ThemedView } from '@/components/ui/themed-view';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Mock Data - In a real app, this would be fetched from Supabase using the 'id'
const MOCK_OTHER_USER = {
    id: 'u2',
    name: 'Mike P.',
    username: '@mike_pumps',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400',
    title: 'Bodybuilding Enthusiast',
    bio: 'Training for my first show. Dedicated to the grind. Venice Beach local.',
    followers: '1.2k',
    following: '412',
    isVerified: false,
};

export default function UserProfileScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();

    const isLargeScreen = width >= 1024;

    // Use mock data if ID matches our standard mock user, or a fallback
    const userData = id === 'u1' ? {
        name: 'Coach Sarah',
        username: '@coachsarah',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
        title: 'Certified Performance Coach',
        bio: 'Helping athletes reach their peak. Specialized in plyometrics and explosive power.',
        followers: '25.4k',
        following: '812',
        isVerified: true,
    } : MOCK_OTHER_USER;

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <ProfileHeader username={userData.username} />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '5%' }
                ]}
            >
                <ProfileInfo
                    user={userData}
                    isOwner={false}
                    onFollow={() => console.log('Follow', id)}
                    onMessage={() => router.push({ pathname: '/messages/[id]', params: { id: id as string } })}
                />
                <View style={styles.divider} />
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
    scrollContent: {
        paddingBottom: 100,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(150, 150, 150, 0.1)',
        marginHorizontal: 20,
        marginVertical: 16,
    }
});
