import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface ProfileInfoProps {
    user: {
        name: string;
        username: string;
        avatar: string;
        title: string;
        bio: string;
        followers: string;
        following: string;
        isVerified?: boolean;
    };
    isOwner?: boolean;
    isFollowing?: boolean;
    onEditProfile?: () => void;
    onFollow?: () => void;
    onMessage?: () => void;
}

export function ProfileInfo({ user, isOwner, isFollowing, onEditProfile, onFollow, onMessage }: ProfileInfoProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');
    const textColor = useThemeColor({}, 'text');
    const router = useRouter();

    const handleRelationsPress = (type: 'followers' | 'following') => {
        router.push({
            pathname: '/user/relations',
            params: { type, username: user.username, userId: (user as any).id }
        });
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Avatar uri={user.avatar} size={80} isVerified={user.isVerified} />
                <View style={styles.statsContainer}>
                    <View style={styles.nameContainer}>
                        <ThemedText style={styles.name}>{user.name}</ThemedText>
                    </View>
                    <View style={styles.statsRow}>
                        <Pressable style={styles.statItem} onPress={() => handleRelationsPress('followers')}>
                            <ThemedText style={styles.statValue}>{user.followers}</ThemedText>
                            <ThemedText style={[styles.statLabel, { color: secondaryColor }]}>FOLLOWERS</ThemedText>
                        </Pressable>
                        <Pressable style={styles.statItem} onPress={() => handleRelationsPress('following')}>
                            <ThemedText style={styles.statValue}>{user.following}</ThemedText>
                            <ThemedText style={[styles.statLabel, { color: secondaryColor }]}>FOLLOWING</ThemedText>
                        </Pressable>
                    </View>
                </View>
            </View>
            <View style={styles.bioContainer}>
                <ThemedText style={[styles.bio, { color: textColor }]}>{user.bio}</ThemedText>
            </View>

            <View style={styles.actionRow}>
                {isOwner ? (
                    <>
                        <Pressable
                            style={[styles.primaryButton, { backgroundColor: primaryColor }]}
                            onPress={onEditProfile}
                        >
                            <ThemedText style={styles.primaryButtonText}>Edit Profile</ThemedText>
                        </Pressable>
                        <Pressable style={[styles.secondaryButton, { backgroundColor: badgeBg }]}>
                            <ThemedText style={[styles.secondaryButtonText, { color: badgeText }]}>Share Profile</ThemedText>
                        </Pressable>
                        <Pressable style={[styles.iconButton, { backgroundColor: badgeBg }]}>
                            <IconSymbol name="plus" size={20} color={badgeText} />
                        </Pressable>
                    </>
                ) : (
                    <>
                        <Pressable
                            style={[
                                styles.primaryButton,
                                { backgroundColor: isFollowing ? badgeBg : primaryColor }
                            ]}
                            onPress={onFollow}
                        >
                            <ThemedText style={[styles.primaryButtonText, isFollowing && { color: badgeText }]}>
                                {isFollowing ? 'Following' : 'Follow'}
                            </ThemedText>
                        </Pressable>
                        <Pressable style={[styles.secondaryButton, { backgroundColor: badgeBg }]} onPress={onMessage}>
                            <ThemedText style={[styles.secondaryButtonText, { color: badgeText }]}>Message</ThemedText>
                        </Pressable>
                        <Pressable style={[styles.iconButton, { backgroundColor: badgeBg }]}>
                            <IconSymbol name="person.badge.plus" size={20} color={badgeText} />
                        </Pressable>
                    </>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        paddingBottom: 10,
        paddingTop: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statsContainer: {
        flex: 1,
        marginLeft: 20,
    },
    nameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    name: {
        fontSize: 16,
        fontWeight: '600',
        lineHeight: 28,
    },
    title: {
        fontSize: 14,
        marginBottom: 12,
    },
    statsRow: {
        flexDirection: 'row',
    },
    statItem: {
        marginRight: 24,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
    },
    bioContainer: {
        marginTop: 16,
        marginBottom: 20,
    },
    bio: {
        fontSize: 14,
        lineHeight: 20,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    primaryButton: {
        flex: 2,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    primaryButtonText: {
        color: '#fff',
        fontWeight: '700',
        fontSize: 15,
    },
    secondaryButton: {
        flex: 2,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    secondaryButtonText: {
        fontWeight: '700',
        fontSize: 15,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
