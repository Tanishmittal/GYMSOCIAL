import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';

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
    const secondaryColor = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const router = useRouter();

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
    };

    const handleRelationsPress = (type: 'followers' | 'following') => {
        triggerHaptic();
        router.push({
            pathname: '/user/relations',
            params: { type, username: user.username, userId: (user as any).id },
        });
    };

    const roleTitle = user.title?.trim() || 'ATHLETE';
    const cleanUsername = user.username.startsWith('@') ? user.username : `@${user.username}`;
    const hairlineColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.08)';

    return (
        <View style={styles.wrapper}>
            {/* Top Editorial Identity Block */}
            <View style={styles.heroRow}>
                <LinearGradient
                    colors={
                        isDark
                            ? ['#FF5E3A', '#FF9F0A', '#262630']
                            : ['#0F172A', '#334155', '#CBD5E1']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarGradientRing}
                >
                    <View
                        style={[
                            styles.avatarInnerGap,
                            { backgroundColor: isDark ? '#08080A' : '#FAFAFC' },
                        ]}
                    >
                        <Avatar
                            uri={user.avatar}
                            name={user.name}
                            size={82}
                            isVerified={user.isVerified}
                        />
                    </View>
                </LinearGradient>

                <View style={styles.identityCol}>


                    <View style={styles.nameRow}>
                        <ThemedText
                            style={[styles.displayName, { color: textColor }]}
                            numberOfLines={1}
                        >
                            {user.name}
                        </ThemedText>
                        {user.isVerified && (
                            <IconSymbol name="checkmark.seal.fill" size={18} color="#0A84FF" />
                        )}
                    </View>

                    <ThemedText
                        style={[styles.usernameText, { color: secondaryColor }]}
                        numberOfLines={1}
                    >
                        {cleanUsername}
                    </ThemedText>
                </View>
            </View>

            {/* Bio with Subtle Editorial Accent Bar */}
            {Boolean(user.bio) && (
                <View
                    style={[
                        styles.bioBlock,
                        {
                            borderLeftColor: isDark ? '#FF5E3A' : '#0F172A',
                        },
                    ]}
                >
                    <ThemedText style={[styles.bioText, { color: textColor }]}>
                        {user.bio}
                    </ThemedText>
                </View>
            )}

            {/* Minimalist Editorial Metrics Strip */}
            <View
                style={[
                    styles.metricsStrip,
                    {
                        borderTopColor: hairlineColor,
                        borderBottomColor: hairlineColor,
                    },
                ]}
            >
                <Pressable
                    style={({ pressed }) => [styles.metricCell, pressed && { opacity: 0.65 }]}
                    onPress={() => handleRelationsPress('followers')}
                    hitSlop={6}
                >
                    <ThemedText style={[styles.metricNumber, { color: textColor }]}>
                        {user.followers}
                    </ThemedText>
                    <ThemedText style={[styles.metricLabel, { color: secondaryColor }]}>
                        FOLLOWERS
                    </ThemedText>
                </Pressable>

                <View style={[styles.metricSeparator, { backgroundColor: hairlineColor }]} />

                <Pressable
                    style={({ pressed }) => [styles.metricCell, pressed && { opacity: 0.65 }]}
                    onPress={() => handleRelationsPress('following')}
                    hitSlop={6}
                >
                    <ThemedText style={[styles.metricNumber, { color: textColor }]}>
                        {user.following}
                    </ThemedText>
                    <ThemedText style={[styles.metricLabel, { color: secondaryColor }]}>
                        FOLLOWING
                    </ThemedText>
                </Pressable>

                {user.postsCount !== undefined && (
                    <>
                        <View style={[styles.metricSeparator, { backgroundColor: hairlineColor }]} />
                        <View style={styles.metricCell}>
                            <ThemedText style={[styles.metricNumber, { color: textColor }]}>
                                {user.postsCount}
                            </ThemedText>
                            <ThemedText style={[styles.metricLabel, { color: secondaryColor }]}>
                                POSTS
                            </ThemedText>
                        </View>
                    </>
                )}
            </View>

            {/* Asymmetric Action Row */}
            <View style={styles.actionRow}>
                {isOwner ? (
                    <>
                        <TouchableOpacity
                            style={[
                                styles.primaryAction,
                                { backgroundColor: isDark ? '#FFFFFF' : '#0F172A' },
                            ]}
                            onPress={() => {
                                triggerHaptic();
                                onEditProfile?.();
                            }}
                            activeOpacity={0.85}
                        >
                            <IconSymbol
                                name="pencil"
                                size={15}
                                color={isDark ? '#000000' : '#FFFFFF'}
                            />
                            <ThemedText
                                style={[
                                    styles.primaryActionText,
                                    { color: isDark ? '#000000' : '#FFFFFF' },
                                ]}
                            >
                                Edit Profile
                            </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.secondaryAction,
                                {
                                    backgroundColor: isDark ? '#16161C' : '#F1F3F7',
                                    borderColor: isDark ? '#282832' : '#E2E6EE',
                                },
                            ]}
                            onPress={() => {
                                triggerHaptic();
                                router.push('/create-post');
                            }}
                            activeOpacity={0.85}
                            accessibilityRole="button"
                            accessibilityLabel="Create Post"
                        >
                            <IconSymbol name="plus" size={16} color={textColor} />
                            <ThemedText style={[styles.secondaryActionText, { color: textColor }]}>
                                Create Post
                            </ThemedText>
                        </TouchableOpacity>
                    </>
                ) : (
                    <>
                        <TouchableOpacity
                            style={[
                                styles.primaryAction,
                                { flex: 1.4 },
                                isFollowing
                                    ? {
                                        backgroundColor: 'transparent',
                                        borderWidth: 1.5,
                                        borderColor: isDark ? '#2E2E38' : '#CBD5E1',
                                    }
                                    : { backgroundColor: isDark ? '#FFFFFF' : '#0F172A' },
                            ]}
                            onPress={() => {
                                triggerHaptic();
                                onFollow?.();
                            }}
                            activeOpacity={0.85}
                        >
                            <IconSymbol
                                name={isFollowing ? 'checkmark' : 'person.badge.plus'}
                                size={15}
                                color={
                                    isFollowing
                                        ? textColor
                                        : isDark
                                            ? '#000000'
                                            : '#FFFFFF'
                                }
                            />
                            <ThemedText
                                style={[
                                    styles.primaryActionText,
                                    {
                                        color: isFollowing
                                            ? textColor
                                            : isDark
                                                ? '#000000'
                                                : '#FFFFFF',
                                    },
                                ]}
                            >
                                {isFollowing ? 'Following' : 'Follow'}
                            </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.secondaryAction,
                                {
                                    backgroundColor: isDark ? '#16161C' : '#F1F3F7',
                                    borderColor: isDark ? '#282832' : '#E2E6EE',
                                },
                            ]}
                            onPress={() => {
                                triggerHaptic();
                                onMessage?.();
                            }}
                            activeOpacity={0.85}
                        >
                            <IconSymbol name="paperplane.fill" size={15} color={textColor} />
                            <ThemedText style={[styles.secondaryActionText, { color: textColor }]}>
                                Message
                            </ThemedText>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 18,
        paddingTop: 6,
        marginBottom: 18,
    },
    heroRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    avatarGradientRing: {
        padding: 2.5,
        borderRadius: 48,
    },
    avatarInnerGap: {
        padding: 2.5,
        borderRadius: 45,
    },
    identityCol: {
        flex: 1,
        justifyContent: 'center',
    },
    roleChip: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 5,
        marginBottom: 6,
    },
    rolePulse: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#FF5E3A',
    },
    roleChipText: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    displayName: {
        fontSize: 23,
        fontWeight: '900',
        letterSpacing: -0.6,
    },
    usernameText: {
        fontSize: 13.5,
        fontWeight: '500',
        marginTop: 1,
    },
    bioBlock: {
        marginTop: 16,
        paddingLeft: 12,
        borderLeftWidth: 2,
    },
    bioText: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '400',
    },
    metricsStrip: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 18,
        marginBottom: 16,
        paddingVertical: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    metricCell: {
        flex: 1,
        alignItems: 'flex-start',
        justifyContent: 'center',
        minHeight: 44,
        paddingHorizontal: 4,
    },
    metricNumber: {
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: -0.5,
    },
    metricLabel: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 0.9,
        marginTop: 2,
    },
    metricSeparator: {
        width: StyleSheet.hairlineWidth,
        height: 28,
        marginHorizontal: 12,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    primaryAction: {
        flex: 1,
        minHeight: 46,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
    },
    primaryActionText: {
        fontWeight: '800',
        fontSize: 14,
        letterSpacing: -0.1,
    },
    secondaryAction: {
        flex: 1,
        minHeight: 46,
        borderRadius: 14,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingHorizontal: 16,
    },
    secondaryActionText: {
        fontWeight: '700',
        fontSize: 14,
    },
});
