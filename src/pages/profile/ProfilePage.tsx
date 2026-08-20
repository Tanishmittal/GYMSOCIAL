import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ActiveChallenges } from '@/widgets/profile/active-challenges';
import { PersonalRecords } from '@/widgets/profile/personal-records';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { ProgressPhotos } from '@/widgets/profile/progress-photos';
import { PostGrid } from '@/widgets/shared/post-grid';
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

    const primaryColor = useThemeColor({}, 'primary');
    const borderColor = useThemeColor({}, 'border');

    if (authLoading || profileLoading) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>{LABELS.PROFILE.LOADING_PROFILE}</ThemedText>
                </View>
            </AppShell>
        );
    }

    if (!user) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
                <EmptyState
                    title={LABELS.PROFILE.SIGN_IN_PROMPT}
                    description={LABELS.PROFILE.SIGN_IN_DESC}
                    actionLabel={LABELS.HOME.FIND_PEOPLE}
                    onActionPress={() => router.push('/')}
                />
            </AppShell>
        );
    }

    if (profileError || !profile) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
                <EmptyState
                    title={LABELS.PROFILE.FAILED_LOAD_PROFILE}
                    description={profileError ?? LABELS.COMMON.TRY_AGAIN}
                    actionLabel={LABELS.COMMON.RETRY}
                    onActionPress={retryLoad}
                />
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    isLargeScreen && { paddingHorizontal: '5%' }
                ]}
            >
                {/* Manual Header */}
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>{headerUsername}</ThemedText>
                    </View>
                    <TouchableOpacity
                        style={[styles.headerIcon, { borderColor }]}
                        onPress={() => router.push('/settings')}
                    >
                        <IconSymbol name="gearshape" size={24} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                <ProfileInfo
                    user={profile}
                    isOwner={true}
                    onEditProfile={() => router.push('/edit-profile')}
                />
                <ActiveChallenges userId={user.id} />
                <ProgressPhotos userId={user.id} />
                <PersonalRecords userId={user.id} />
                <PostGrid userId={user.id} />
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        marginBottom: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '900',
    },
    headerIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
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
