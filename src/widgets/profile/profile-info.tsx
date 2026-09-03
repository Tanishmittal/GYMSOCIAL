import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';

interface ProfileInfoProps {
    user: {
        id?: string;
        name: string;
        username: string;
        avatar: string;
        title?: string;
        bio?: string;
        followers: string | number;
        following: string | number;
        postsCount?: string | number;
        isVerified?: boolean;
    };
    isOwner?: boolean;
    isFollowing?: boolean;
    onEditProfile?: () => void;
    onFollow?: () => void;
    onMessage?: () => void;
}

export function ProfileInfo({
    user,
    isOwner,
    isFollowing,
    onEditProfile,
    onFollow,
    onMessage,
}: ProfileInfoProps) {
    const isDark = useColorScheme() === 'dark';
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');
    const textColor = useThemeColor({}, 'text');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const router = useRouter();

    const handleRelationsPress = (type: 'followers' | 'following') => {
        router.push({
            pathname: '/user/relations',
            params: { type, username: user.username, userId: (user as any).id },
        });
    };

    const roleTitle = user.title?.trim() || 'ATHLETE';
    const cleanUsername = user.username.startsWith('@') ? user.username : `@${user.username}`;

    return (
        <View style={styles.cardOuterWrapper}>
            <View style={[styles.islandCard, { backgroundColor: cardBg, borderColor }]}>
                {/* Profile Header Row */}
                <View style={styles.profileHeaderRow}>
                    <View style={[styles.avatarRing, { borderColor: accentColor }]}>
                        <Avatar
                            uri={user.avatar}
                            size={72}
                            isVerified={user.isVerified}
                        />
                    </View>

                    <View style={styles.headerDetails}>
                        <View style={styles.nameRow}>
                            <ThemedText style={[styles.displayName, { color: textColor }]} numberOfLines={1}>
                                {user.name}
                            </ThemedText>
                            {user.isVerified && (
                                <IconSymbol name="checkmark.seal.fill" size={16} color="#0A84FF" />
                            )}
                        </View>

                        <ThemedText style={[styles.usernameText, { color: secondaryColor }]} numberOfLines={1}>
                            {cleanUsername}
                        </ThemedText>

                        {/* Sleek Role / Tier Pill */}
                        <View style={[styles.tagPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)' }]}>
                            <View style={[styles.tagDot, { backgroundColor: accentColor }]} />
                            <ThemedText style={[styles.tagPillText, { color: textColor }]}>
                                {roleTitle.toUpperCase()}
                            </ThemedText>
                        </View>
                    </View>
                </View>

                {/* Bio Section */}
                {Boolean(user.bio) && (
                    <View style={styles.bioContainer}>
                        <ThemedText style={[styles.bioText, { color: textColor }]}>
                            {user.bio}
                        </ThemedText>
                    </View>
                )}

                {/* Metric Bar (Followers, Following) */}
                <View
                    style={[
                        styles.metricBar,
                        { backgroundColor: isDark ? '#18181B' : '#F4F4F5' },
                    ]}
                >
                    <Pressable
                        style={styles.metricItem}
                        onPress={() => handleRelationsPress('followers')}
                        hitSlop={8}
                    >
                        <ThemedText style={[styles.metricValueText, { color: textColor }]}>
                            {user.followers}
                        </ThemedText>
                        <ThemedText style={[styles.metricUnitText, { color: secondaryColor }]}>
                            FOLLOWERS
                        </ThemedText>
                        <View style={[styles.metricUnderline, { backgroundColor: accentColor }]} />
                    </Pressable>

                    <View style={[styles.metricDivider, { backgroundColor: borderColor }]} />

                    <Pressable
                        style={styles.metricItem}
                        onPress={() => handleRelationsPress('following')}
                        hitSlop={8}
                    >
                        <ThemedText style={[styles.metricValueText, { color: textColor }]}>
                            {user.following}
                        </ThemedText>
                        <ThemedText style={[styles.metricUnitText, { color: secondaryColor }]}>
                            FOLLOWING
                        </ThemedText>
                        <View style={[styles.metricUnderline, { backgroundColor: primaryColor }]} />
                    </Pressable>
                </View>

                {/* Action Buttons Row */}
                <View style={styles.actionRow}>
                    {isOwner ? (
                        <TouchableOpacity
                            style={[styles.primaryPillBtn, { backgroundColor: primaryColor }]}
                            onPress={onEditProfile}
                            activeOpacity={0.8}
                        >
                            <IconSymbol name="pencil" size={15} color={isDark ? '#000000' : '#FFFFFF'} />
                            <ThemedText style={[styles.primaryBtnText, { color: isDark ? '#000000' : '#FFFFFF' }]}>
                                Edit Profile
                            </ThemedText>
                        </TouchableOpacity>
                    ) : (
                        <>
                            <TouchableOpacity
                                style={[
                                    styles.primaryPillBtn,
                                    { backgroundColor: isFollowing ? badgeBg : primaryColor },
                                ]}
                                onPress={onFollow}
                                activeOpacity={0.8}
                            >
                                <ThemedText
                                    style={[
                                        styles.primaryBtnText,
                                        { color: isFollowing ? badgeText : (isDark ? '#000000' : '#FFFFFF') },
                                    ]}
                                >
                                    {isFollowing ? 'Following' : 'Follow'}
                                </ThemedText>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.secondaryPillBtn, { backgroundColor: badgeBg }]}
                                onPress={onMessage}
                                activeOpacity={0.8}
                            >
                                <IconSymbol name="paperplane.fill" size={14} color={badgeText} />
                                <ThemedText style={[styles.secondaryBtnText, { color: badgeText }]}>
                                    Message
                                </ThemedText>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        </View>

    );
}

const styles = StyleSheet.create({
    cardOuterWrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 12,
        marginBottom: 14,
    },
    islandCard: {
        borderRadius: 26,
        padding: 16,
        borderWidth: 1,
        elevation: 0,
    },
    profileHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    avatarRing: {
        borderWidth: 2,
        borderRadius: 42,
        padding: 2,
    },
    headerDetails: {
        flex: 1,
        justifyContent: 'center',
        gap: 3,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    displayName: {
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    usernameText: {
        fontSize: 13,
        fontWeight: '500',
    },
    tagPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 12,
        marginTop: 4,
        gap: 5,
    },
    tagDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    tagPillText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.6,
    },
    bioContainer: {
        marginTop: 12,
        paddingHorizontal: 2,
    },
    bioText: {
        fontSize: 13.5,
        lineHeight: 19,
        fontWeight: '400',
    },
    metricBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        borderRadius: 18,
        paddingVertical: 11,
        paddingHorizontal: 14,
        marginTop: 14,
        marginBottom: 12,
    },
    metricItem: {
        alignItems: 'center',
        flex: 1,
        minHeight: 44,
        justifyContent: 'center',
    },
    metricValueText: {
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    metricUnitText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.6,
        marginTop: 2,
    },
    metricUnderline: {
        height: 2.5,
        width: 24,
        borderRadius: 2,
        marginTop: 4,
    },
    metricDivider: {
        width: 1,
        height: 24,
        opacity: 0.5,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    primaryPillBtn: {
        flex: 1,
        minHeight: 44,
        borderRadius: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingHorizontal: 16,
    },
    primaryBtnText: {
        fontWeight: '700',
        fontSize: 14,
    },
    secondaryPillBtn: {
        flex: 1,
        minHeight: 44,
        borderRadius: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 16,
    },
    secondaryBtnText: {
        fontWeight: '700',
        fontSize: 14,
    },
    circleActionBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

