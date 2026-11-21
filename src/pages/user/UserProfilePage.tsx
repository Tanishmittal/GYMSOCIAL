import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getAppShareUrl } from '@/utils/share';
import { ScreenHeader } from '@/widgets/headers';
import { PersonalRecords } from '@/widgets/profile/personal-records';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { PostGrid } from '@/widgets/shared/post-grid';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useUserProfilePage } from './useUserProfilePage';

export function UserProfilePage() {
    const router = useRouter();
    const { id, userData, loading, isFollowing, isOwner, handleFollow, handleMessage } = useUserProfilePage();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;
    const accentColor = useThemeColor({}, 'accent');

    const handleShare = async () => {
        try {
            const username = userData?.username?.replace('@', '') || 'user';
            const shareUrl = getAppShareUrl(`/user/${username}`);
            await Share.share({
                message: `Check out ${userData?.name || username}'s profile on GymSocial!\n${shareUrl}`,
                title: `${userData?.name || 'Profile'} on GymSocial`,
                url: Platform.OS === 'ios' ? shareUrl : undefined,
            });
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to share profile');
        }
    };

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
            <ScreenHeader
                title={userData.username || 'Profile'}
                leftAction="back"
                rightActions={[
                    {
                        icon: 'square.and.arrow.up',
                        onPress: handleShare,
                        accessibilityLabel: 'Share Profile',
                    },
                ]}
            />


            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '5%' },
                ]}
            >
                <ProfileInfo
                    user={userData}
                    isOwner={isOwner}
                    isFollowing={isFollowing}
                    onEditProfile={() => router.push('/edit-profile')}
                    onFollow={handleFollow}
                    onMessage={handleMessage}
                />


                <PersonalRecords userId={id as string} />

                <PostGrid userId={id as string} />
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
        paddingTop: 8,
        paddingBottom: 100,
    },
});

