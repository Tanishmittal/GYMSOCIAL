import React, { useEffect } from 'react';
import { StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfileInfo } from '@/components/profile/profile-info';
import { AchievementBadges } from '@/components/profile/achievement-badges';
import { PersonalRecords } from '@/components/profile/personal-records';
import { UserPostGrid } from '@/components/profile/user-post-grid';
import { ProfileHeader } from '@/components/headers/profile-header';
import { useNavigation } from '@/components/navigation/navigation-context';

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
                <ProfileInfo user={MOCK_USER} />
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
    }
});
