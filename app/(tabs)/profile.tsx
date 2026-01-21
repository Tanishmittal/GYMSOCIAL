import { ProfileHeader } from '@/components/headers/profile-header';
import { useNavigation } from '@/components/navigation/navigation-context';
import { AchievementBadges } from '@/components/profile/achievement-badges';
import { PersonalRecords } from '@/components/profile/personal-records';
import { ProfileInfo } from '@/components/profile/profile-info';
import { UserPostGrid } from '@/components/profile/user-post-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useAuth } from '@/services/auth-context';
import { ProfileService } from '@/services/profile.service';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const { setHideHeader } = useNavigation();
    const { user, loading: authLoading } = useAuth();

    const isLargeScreen = width >= 1024;

    // Hide the global header when this screen is active
    useEffect(() => {
        setHideHeader(true);
        return () => setHideHeader(false);
    }, [setHideHeader]);

    const [profileLoading, setProfileLoading] = useState(true);
    const [profileError, setProfileError] = useState<string | null>(null);
    const [profile, setProfile] = useState<{
        name: string;
        username: string;
        avatar: string;
        title: string;
        bio: string;
        followers: string;
        following: string;
        isVerified?: boolean;
    } | null>(null);

    useEffect(() => {
        const userId = user?.id;
        if (!userId) {
            setProfileLoading(false);
            return;
        }

        let mounted = true;
        (async () => {
            setProfileLoading(true);
            setProfileError(null);
            const res = await ProfileService.getProfileDetails(userId);
            if (!mounted) return;

            if (res.error) {
                // @ts-ignore
                setProfileError(res.error.message || 'Failed to load profile');
                setProfile(null);
            } else if (res.data) {
                setProfile({
                    name: res.data.fullName,
                    username: res.data.username ? `@${res.data.username}` : '@',
                    avatar: res.data.avatarUrl,
                    title: res.data.title,
                    bio: res.data.bio,
                    followers: String(res.data.followersCount),
                    following: String(res.data.followingCount),
                    isVerified: res.data.isVerified,
                });
            }
            setProfileLoading(false);
        })();

        return () => {
            mounted = false;
        };
    }, [user?.id]);

    const headerUsername = useMemo(() => profile?.username ?? '@', [profile?.username]);

    if (authLoading || profileLoading) {
        return (
            <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>Loading profile...</ThemedText>
                </View>
            </ThemedView>
        );
    }

    if (!user) {
        return (
            <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
                <EmptyState
                    title="Sign in to view your profile"
                    description="Create an account to save workouts, follow friends, and get personalized recommendations."
                    actionLabel="Go to feed"
                    onActionPress={() => router.push('/')}
                />
            </ThemedView>
        );
    }

    if (profileError || !profile) {
        return (
            <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
                <EmptyState
                    title="Couldn’t load your profile"
                    description={profileError ?? 'Please try again.'}
                    actionLabel="Retry"
                    onActionPress={() => {
                        // trigger effect by setting loading state
                        setProfileLoading(true);
                        setProfileError(null);
                        setProfile(null);
                    }}
                />
            </ThemedView>
        );
    }

    return (
        <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
            <ProfileHeader username={headerUsername} />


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
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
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
