import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { ProgressPhotos } from '@/widgets/profile/progress-photos';
import { PostGrid } from '@/widgets/shared/post-grid';
import { getAppShareUrl } from '@/utils/share';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    Platform,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfilePage } from './useProfilePage';

export function ProfilePage() {
    const isDark = useColorScheme() === 'dark';
    const insets = useSafeAreaInsets();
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
        refreshing,
        handleRefresh,
        retryLoad,
    } = useProfilePage();

    const textColor = useThemeColor({}, 'text');
    const primaryColor = useThemeColor({}, 'primary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');
    const accentColor = useThemeColor({}, 'accent');

    const handleShareProfile = async () => {
        try {
            const username = profile?.username?.replace('@', '') || 'user';
            const shareUrl = getAppShareUrl(`/user/${username}`);
            await Share.share({
                message: `Check out ${profile?.name || username}'s profile on GymSocial!\n${shareUrl}`,
                title: `${profile?.name || 'Profile'} on GymSocial`,
                url: Platform.OS === 'ios' ? shareUrl : undefined,
            });
        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to share profile');
        }
    };

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    if (authLoading || profileLoading) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={accentColor} />
                    <ThemedText style={styles.loadingText}>{LABELS.PROFILE.LOADING_PROFILE}</ThemedText>
                </View>
            </AppShell>
        );
    }

    if (!user) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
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
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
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
        <AppShell hideHeaderOnMobile={true} background={backgroundLayer}>
            <View style={styles.screenContainer}>
                {/* Floating Top Header Bar */}
                <View style={styles.topHeader}>
                    <View style={styles.headerLeft}>
                        <ThemedText style={[styles.headerUsername, { color: textColor }]} numberOfLines={1}>
                            {headerUsername}
                        </ThemedText>
                        {profile?.isVerified && (
                            <IconSymbol name="checkmark.seal.fill" size={16} color="#0A84FF" />
                        )}
                    </View>

                    <View style={styles.headerActions}>
                        <TouchableOpacity
                            style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                            onPress={handleShareProfile}
                            activeOpacity={0.7}
                            accessibilityLabel="Share Profile"
                        >
                            <IconSymbol name="square.and.arrow.up" size={18} color={textColor} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                            onPress={() => router.push('/settings')}
                            activeOpacity={0.7}
                            accessibilityLabel="Settings"
                        >
                            <IconSymbol name="gearshape" size={18} color={textColor} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Profile Content */}
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.scrollContent,
                        isLargeScreen && { paddingHorizontal: '5%' },
                    ]}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            tintColor={accentColor}
                            colors={[accentColor]}
                        />
                    }
                >
                    <ProfileInfo
                        user={profile}
                        isOwner={true}
                        onEditProfile={() => router.push('/edit-profile')}
                    />

                    <ProgressPhotos userId={user.id} />

                    <PostGrid userId={user.id} />
                </ScrollView>
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    screenContainer: {
        flex: 1,
    },
    topHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 8,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },

    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    headerUsername: {
        fontSize: 20,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    floatingHeaderCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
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
        fontSize: 14,
    },
    scrollContent: {
        paddingTop: 6,
        paddingBottom: 100,
    },
});

