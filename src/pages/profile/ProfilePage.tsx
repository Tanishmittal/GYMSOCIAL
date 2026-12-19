import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { getAppShareUrl } from '@/utils/share';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import { PostGrid } from '@/widgets/shared/post-grid';
import { useUserSafety } from '@/widgets/shared/user-safety';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
    ActivityIndicator,
    Alert,
    Platform,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfilePage } from './useProfilePage';

export interface ProfilePageProps {
    targetUserId?: string;
    isTabMode?: boolean;
}

export function ProfilePage({ targetUserId, isTabMode = !targetUserId }: ProfilePageProps) {
    const isDark = useColorScheme() === 'dark';
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const {
        user,
        effectiveUserId,
        isOwner,
        isFollowing,
        authLoading,
        profileLoading,
        profileError,
        profile,
        headerUsername,
        refreshing,
        handleRefresh,
        retryLoad,
        handleFollow,
        handleMessage,
    } = useProfilePage(targetUserId);
    const safety = useUserSafety(user?.id, effectiveUserId, profile?.name || 'User');

    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.selectionAsync().catch(() => { });
        }
    };

    const handleShareProfile = async () => {
        triggerHaptic();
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
                StyleSheet.absoluteFill,
                { backgroundColor: isDark ? '#08080A' : '#FAFAFC' },
            ]}
        />
    );

    const headerTopPadding = isTabMode ? Math.max(insets.top + 8, 16) : Math.max(insets.top + 6, 14);

    if (authLoading || profileLoading) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <View style={[styles.screenContainer, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
                    {!isTabMode && (
                        <View style={[styles.topHeader, { paddingTop: headerTopPadding }]}>
                            <TouchableOpacity
                                style={[
                                    styles.headerCircleBtn,
                                    {
                                        backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                        borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                    },
                                ]}
                                onPress={() => router.back()}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                accessibilityLabel="Go back"
                            >
                                <IconSymbol name="chevron.left" size={20} color={textColor} />
                            </TouchableOpacity>
                        </View>
                    )}
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={accentColor} />
                        <ThemedText style={[styles.loadingText, { color: secondaryText }]}>
                            {LABELS.PROFILE.LOADING_PROFILE}
                        </ThemedText>
                    </View>
                </View>
            </AppShell>
        );
    }

    if (isTabMode && !user) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <View style={[styles.screenContainer, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
                    <EmptyState
                        title={LABELS.PROFILE.SIGN_IN_PROMPT}
                        description={LABELS.PROFILE.SIGN_IN_DESC}
                        actionLabel={LABELS.HOME.FIND_PEOPLE}
                        onActionPress={() => router.push('/')}
                    />
                </View>
            </AppShell>
        );
    }

    if (profileError || !profile) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <View style={[styles.screenContainer, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
                    {!isTabMode && (
                        <View style={[styles.topHeader, { paddingTop: headerTopPadding }]}>
                            <TouchableOpacity
                                style={[
                                    styles.headerCircleBtn,
                                    {
                                        backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                        borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                    },
                                ]}
                                onPress={() => router.back()}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                accessibilityLabel="Go back"
                            >
                                <IconSymbol name="chevron.left" size={20} color={textColor} />
                            </TouchableOpacity>
                        </View>
                    )}
                    <EmptyState
                        title={LABELS.PROFILE.FAILED_LOAD_PROFILE}
                        description={profileError ?? LABELS.COMMON.TRY_AGAIN}
                        actionLabel={LABELS.COMMON.RETRY}
                        onActionPress={retryLoad}
                    />
                </View>
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
            <View style={[styles.screenContainer, { backgroundColor: isDark ? '#08080A' : '#FAFAFC' }]}>
                {/* Sleek Modern Header */}
                <View
                    style={[
                        styles.topHeader,
                        {
                            paddingTop: headerTopPadding,
                            borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                        },
                    ]}
                >
                    <View style={styles.headerLeft}>
                        {!isTabMode && (
                            <TouchableOpacity
                                style={[
                                    styles.headerCircleBtn,
                                    {
                                        backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                        borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                    },
                                ]}
                                onPress={() => router.back()}
                                activeOpacity={0.7}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                accessibilityLabel="Go back"
                                accessibilityRole="button"
                            >
                                <IconSymbol name="chevron.left" size={20} color={textColor} />
                            </TouchableOpacity>
                        )}

                        <View style={styles.headerTitleGroup}>
                            <ThemedText style={[styles.headerUsername, { color: textColor }]} numberOfLines={1}>
                                {headerUsername}
                            </ThemedText>
                            {profile.isVerified && (
                                <IconSymbol name="checkmark.seal.fill" size={16} color="#0A84FF" />
                            )}
                        </View>
                    </View>

                    <View style={styles.headerActions}>
                        {safety.menu}
                        <TouchableOpacity
                            style={[
                                styles.headerCircleBtn,
                                {
                                    backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                    borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                },
                            ]}
                            onPress={handleShareProfile}
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityLabel="Share Profile"
                            accessibilityRole="button"
                        >
                            <IconSymbol name="square.and.arrow.up" size={18} color={textColor} />
                        </TouchableOpacity>

                        {isOwner && (
                            <>
                                <TouchableOpacity
                                    style={[
                                        styles.headerCircleBtn,
                                        {
                                            backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                            borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                        },
                                    ]}
                                    onPress={() => {
                                        triggerHaptic();
                                        router.push('/my-memberships' as any);
                                    }}
                                    activeOpacity={0.7}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    accessibilityLabel="My Gym Memberships"
                                    accessibilityRole="button"
                                >
                                    <IconSymbol name="creditcard.fill" size={18} color={textColor} />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.headerCircleBtn,
                                        {
                                            backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                                            borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                                        },
                                    ]}
                                    onPress={() => {
                                        triggerHaptic();
                                        router.push('/settings');
                                    }}
                                    activeOpacity={0.7}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    accessibilityLabel="Settings"
                                    accessibilityRole="button"
                                >
                                    <IconSymbol name="gearshape" size={18} color={textColor} />
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>

                {/* Unified Profile Scroll Content */}
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: Math.max(insets.bottom + 80, 100) },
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
                    {safety.notice ?? (
                        <>
                            <ProfileInfo
                                user={profile}
                                isOwner={isOwner}
                                isFollowing={isFollowing}
                                onEditProfile={() => router.push('/edit-profile')}
                                onFollow={handleFollow}
                                onMessage={handleMessage}
                            />
                            <PostGrid userId={effectiveUserId} showPRsTab={true} isOwner={isOwner} />
                        </>
                    )}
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
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    headerTitleGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    headerUsername: {
        fontSize: 19,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    headerCircleBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: 20,
    },
    loadingText: {
        fontSize: 14,
        fontWeight: '600',
    },
    scrollContent: {
        paddingTop: 12,
    },
    tabBarWrapper: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        marginBottom: 14,
    },
    tabBar: {
        flexDirection: 'row',
        padding: 5,
        borderRadius: 20,
        borderWidth: 1,
        gap: 6,
    },
    tabItem: {
        flex: 1,
        minHeight: 40,
        borderRadius: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: '700',
    },
});
