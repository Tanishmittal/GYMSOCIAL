import { BREAKPOINTS } from '@/constants/layout';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useUnreadMessages } from '@/hooks/use-unread-messages';
import { useUnreadNotifications } from '@/hooks/use-unread-notifications';
import { useAuth } from '@/services/auth-context';
import { useNavigation } from '@/ui-state/navigation-context';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function GlobalHeader() {
    const { width } = useWindowDimensions();
    const isDesktop = width >= BREAKPOINTS.DESKTOP;

    if (isDesktop && Platform.OS === 'web') {
        return <DesktopHeader />;
    }

    return <MobileHeader />;
}

function DesktopHeader() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const iconColor = useThemeColor({}, 'icon');
    const { user } = useAuth();
    const { setChatOpen, toggleHub } = useNavigation();
    const { unreadCount } = useUnreadNotifications();
    const { unreadCount: unreadMessagesCount } = useUnreadMessages();
    const placeholderColor = '#8E8E93';

    const userMeta = user?.user_metadata;
    const displayName = userMeta?.full_name || userMeta?.name || userMeta?.username || user?.email?.split('@')[0] || 'Profile';
    const avatarUrl = userMeta?.avatar_url || userMeta?.avatar;

    return (
        <View style={[styles.desktopContainer, { backgroundColor, borderBottomColor: borderColor }]}>
            <View style={styles.leftSection}>
                <TouchableOpacity
                    style={[styles.iconButton, { marginRight: 8 }]}
                    onPress={toggleHub}
                    accessibilityLabel="Creator Hub"
                    accessibilityRole="button"
                >
                    <IconSymbol name="square.grid.2x2.fill" size={20} color={iconColor} />
                </TouchableOpacity>
                <ThemedText style={styles.brandText}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.centerSection}>
                <View style={[styles.searchContainer, { backgroundColor: '#F2F4F7' }]}>
                    <IconSymbol name="search" size={20} color={placeholderColor} />
                    <TextInput
                        placeholder="Search trainers, gyms, or workouts..."
                        placeholderTextColor={placeholderColor}
                        style={styles.desktopSearchInput}
                    />
                </View>
            </View>

            <View style={styles.rightSection}>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => {
                        router.push('/(tabs)/post');
                    }}
                    accessibilityLabel="Create Post"
                    accessibilityRole="button"
                >
                    <IconSymbol name="plus.circle.fill" size={22} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => setChatOpen(true)}
                    accessibilityLabel="Chat"
                    accessibilityRole="button"
                >
                    <View style={styles.iconWrapper}>
                        <IconSymbol name="paperplane.fill" size={20} color={iconColor} />
                        {unreadMessagesCount > 0 && (
                            <View style={[styles.unreadBadge, { borderColor: backgroundColor }]}>
                                <ThemedText style={styles.unreadBadgeText}>
                                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => router.push('/notifications')}
                    accessibilityLabel="Notifications"
                    accessibilityRole="button"
                >
                    <View style={styles.iconWrapper}>
                        <IconSymbol name="bell.fill" size={24} color={iconColor} />
                        {unreadCount > 0 && (
                            <View style={[styles.unreadBadge, { borderColor: backgroundColor }]}>
                                <ThemedText style={styles.unreadBadgeText}>
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
                <TouchableOpacity style={styles.userBadge} onPress={() => router.push('/profile')}>
                    <Avatar uri={avatarUrl} name={displayName} size={32} />
                    {width > 1200 && <ThemedText style={styles.userName}>{displayName}</ThemedText>}
                </TouchableOpacity>
            </View>
        </View>
    );
}

function MobileHeader() {
    const insets = useSafeAreaInsets();
    const iconColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');
    const { toggleSidebar, toggleHub } = useNavigation();
    const { unreadCount } = useUnreadNotifications();
    const { unreadCount: unreadMessagesCount } = useUnreadMessages();
    const router = useRouter();

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
    };

    return (
        <View style={[styles.mobileContainer, { paddingTop: insets.top + 6 }]}>
            <View style={styles.leftSectionMobile}>
                {Platform.OS === 'web' && (
                    <TouchableOpacity
                        style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        onPress={() => {
                            triggerHaptic();
                            toggleSidebar();
                        }}
                        accessibilityLabel="Toggle menu"
                        accessibilityRole="button"
                    >
                        <IconSymbol name="menu" size={20} color={iconColor} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={() => {
                        triggerHaptic();
                        toggleHub();
                    }}
                    accessibilityLabel="Hub"
                    accessibilityRole="button"
                >
                    <IconSymbol name="square.grid.2x2.fill" size={19} color={iconColor} />
                </TouchableOpacity>

                <ThemedText style={styles.brandTextMobile} numberOfLines={1}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.rightSectionMobile}>
                <TouchableOpacity
                    style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={() => {
                        triggerHaptic();
                        router.push('/(tabs)/post');
                    }}
                    accessibilityLabel="Create Post"
                    accessibilityRole="button"
                >
                    <IconSymbol name="plus.fill" size={18} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.floatingHeaderCircle, { backgroundColor: cardBg, borderColor }]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={() => {
                        triggerHaptic();
                        router.push('/messages');
                    }}
                    accessibilityLabel="Messages"
                    accessibilityRole="button"
                >
                    <View style={styles.iconWrapper}>
                        <IconSymbol name="paperplane.fill" size={18} color={iconColor} />
                        {unreadMessagesCount > 0 && (
                            <View style={[styles.unreadBadge, { borderColor: cardBg }]}>
                                <ThemedText style={styles.unreadBadgeText}>
                                    {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                                </ThemedText>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[
                        unreadCount > 0 ? styles.floatingNotificationPill : styles.floatingHeaderCircle,
                        { backgroundColor: cardBg, borderColor },
                    ]}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={() => {
                        triggerHaptic();
                        router.push('/notifications');
                    }}
                    accessibilityLabel="Notifications"
                    accessibilityRole="button"
                >
                    <IconSymbol name="bell.fill" size={19} color={iconColor} />
                    {unreadCount > 0 && (
                        <ThemedText style={[styles.headerPillCountText, { color: iconColor }]}>
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </ThemedText>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    desktopContainer: {
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 0,
        borderBottomWidth: 1,
        backgroundColor: '#fff',
    },
    mobileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingBottom: 6,
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        width: 150,
    },
    leftSectionMobile: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 8,
    },
    brandText: {
        fontSize: 22,
        fontWeight: '900',
        letterSpacing: 1,
    },
    brandTextMobile: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    centerSection: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    centerSectionMobile: {
        flex: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        maxWidth: 500,
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 10,
    },
    desktopSearchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        outlineStyle: 'none',
    } as any,
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 6,
    },
    rightSectionMobile: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 8,
    },
    floatingHeaderCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 0,
    },
    floatingNotificationPill: {
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 20,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        elevation: 0,
    },
    headerPillCountText: {
        fontSize: 13,
        fontWeight: '800',
    },
    iconButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconWrapper: {
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    unreadBadge: {
        position: 'absolute',
        top: -4,
        right: -6,
        backgroundColor: '#FF3B30',
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        paddingHorizontal: 3,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
    },
    unreadBadgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '800',
        lineHeight: 11,
        textAlign: 'center',
    },
    userBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 16,
        paddingLeft: 16,
        borderLeftWidth: 1,
        borderLeftColor: '#E5E5EA',
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    userName: {
        marginLeft: 10,
        fontSize: 14,
        fontWeight: '600',
    },
});
