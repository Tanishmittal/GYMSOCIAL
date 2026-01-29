import { EmptyState } from '@/elements/empty-state';
import { ThemedText } from '@/elements/themed-text';
import { AppShell } from '@/layouts/AppShell';
import { ScreenHeader } from '@/widgets/headers';
import { AchievementBadges } from '@/widgets/profile/achievement-badges';
import { PersonalRecords } from '@/widgets/profile/personal-records';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { UserPostGrid } from '@/widgets/profile/user-post-grid';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useProfilePage } from './useProfilePage';

export function ProfilePage() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const {
        user,
        authLoading,
        profileLoading,
        profileError,
        profile,
        headerUsername,
        retryLoad,
        setHideHeader
    } = useProfilePage();

    if (authLoading || profileLoading) {
        return (
            <AppShell hideHeaderOnMobile={true}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>Loading profile...</ThemedText>
                </View>
            </AppShell>
        );
    }

    if (!user) {
        return (
            <AppShell hideHeaderOnMobile={true}>
                <EmptyState
                    title="Sign in to view your profile"
                    description="Create an account to save workouts, follow friends, and get personalized recommendations."
                    actionLabel="Go to feed"
                    onActionPress={() => router.push('/')}
                />
            </AppShell>
        );
    }

    if (profileError || !profile) {
        return (
            <AppShell hideHeaderOnMobile={true}>
                <EmptyState
                    title="Couldn’t load your profile"
                    description={profileError ?? 'Please try again.'}
                    actionLabel="Retry"
                    onActionPress={retryLoad}
                />
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile={true}>
            <ScreenHeader
                title={headerUsername}
                leftAction="back"
                rightActions={[
                    { icon: 'bell.fill', onPress: () => router.push('/notifications') },
                    { icon: 'ellipsis', onPress: () => router.push('/settings') }
                ]}
            />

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
                    user={profile}
                    isOwner={true}
                    onEditProfile={() => router.push('/edit-profile')}
                />
                <AchievementBadges userId={user.id} />
                <PersonalRecords userId={user.id} />
                <UserPostGrid userId={user.id} />
            </ScrollView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: 20,
    },
    loadingText: {
        opacity: 0.7,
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
