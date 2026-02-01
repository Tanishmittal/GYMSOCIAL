import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import { AchievementBadges } from '@/widgets/profile/achievement-badges';
import { PersonalRecords } from '@/widgets/profile/personal-records';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { UserPostGrid } from '@/widgets/profile/user-post-grid';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useUserProfilePage } from './useUserProfilePage';

export function UserProfilePage() {
    const { id, userData, loading, handleFollow, handleMessage } = useUserProfilePage();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;
    const accentColor = useThemeColor({}, 'accent');

    if (loading || !userData) {
        return (
            <ThemedView style={styles.container}>
                <ScreenHeader title="Profile" leftAction="back" />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={accentColor} />
                </View>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title={userData.username || 'Profile'} leftAction="back" />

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
                    onFollow={handleFollow}
                    onMessage={handleMessage}
                />
                <View style={styles.divider} />
                <AchievementBadges userId={id as string} />
                <PersonalRecords userId={id as string} />
                <UserPostGrid userId={id as string} />
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
