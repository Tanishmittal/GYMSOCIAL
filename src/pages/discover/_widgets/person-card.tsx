import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { Profile } from '@/types';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

interface PersonCardProps {
    person: Profile;
    fullWidth?: boolean;
    isFollowing?: boolean;
    onToggleFollow?: (userId: string) => void;
}

export function PersonCard({ person, fullWidth, isFollowing = false, onToggleFollow }: PersonCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');

    const { user: authUser } = useAuth();
    const currentUserId = authUser?.id;
    const isSelf = currentUserId === person.id;

    const handleFollow = (e: any) => {
        e?.stopPropagation?.();
        if (!currentUserId || isSelf) return;

        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }

        onToggleFollow?.(person.id);
    };

    const followButton = !isSelf ? (
        <TouchableOpacity
            style={[
                styles.followButton,
                { backgroundColor: isFollowing ? badgeBg : primaryColor },
                fullWidth && styles.followButtonFullWidth,
            ]}
            activeOpacity={0.8}
            onPress={handleFollow}
        >
            <ThemedText style={[styles.followText, isFollowing && { color: badgeText }]}>
                {isFollowing ? 'Following' : 'Follow'}
            </ThemedText>
        </TouchableOpacity>
    ) : null;

    const subtitleContent = (
        <View style={fullWidth ? styles.rowSubtitle : styles.cardSubtitle}>
            {person.isTrainer && person.specialty ? (
                <ThemedText numberOfLines={1} style={[styles.specialtyText, { color: secondaryColor }]}>
                    {person.specialty}
                </ThemedText>
            ) : null}
            {person.followersCount !== undefined && person.followersCount > 0 ? (
                <ThemedText numberOfLines={1} style={[styles.followerText, { color: secondaryColor }]}>
                    {person.followersCount} {person.followersCount === 1 ? 'follower' : 'followers'}
                </ThemedText>
            ) : (
                <ThemedText numberOfLines={1} style={[styles.followerText, { color: secondaryColor }]}>
                    {person.isTrainer ? 'Coach' : 'Athlete'}
                </ThemedText>
            )}
        </View>
    );

    if (fullWidth) {
        return (
            <View style={[styles.fullWidthWrapper, { backgroundColor: cardBg, borderColor }]}>
                <UserIdentity
                    user={{
                        id: person.id,
                        name: person.name,
                        username: person.username,
                        avatar: person.avatar,
                        isVerified: person.isVerified,
                        isTrainer: person.isTrainer,
                    }}
                    size={50}
                    subtitle={subtitleContent}
                    rightAction={followButton}
                    style={styles.fullWidthIdentity}
                />
            </View>
        );
    }

    return (
        <UserIdentity
            layout="card"
            user={{
                id: person.id,
                name: person.name,
                username: person.username,
                avatar: person.avatar,
                isVerified: person.isVerified,
                isTrainer: person.isTrainer,
            }}
            size="xl"
            subtitle={subtitleContent}
            bottomAction={followButton}
            style={styles.cardContainer}
        />
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        width: 156,
        marginRight: 12,
        minHeight: 210,
        borderRadius: 22,
    },
    fullWidthWrapper: {
        width: '100%',
        marginBottom: 12,
        borderRadius: 22,
        borderWidth: 1,
        padding: 14,
    },
    fullWidthIdentity: {
        flex: 1,
    },
    rowSubtitle: {
        gap: 2,
    },
    cardSubtitle: {
        alignItems: 'center',
        gap: 2,
        marginTop: 2,
    },
    specialtyText: {
        fontSize: 11,
        fontWeight: '600',
    },
    followerText: {
        fontSize: 11,
        fontWeight: '500',
    },
    followButton: {
        width: '100%',
        minHeight: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 6,
    },
    followButtonFullWidth: {
        width: 96,
        minHeight: 34,
        borderRadius: 17,
        marginTop: 0,
    },
    followText: {
        color: '#FFFFFF',
        fontSize: 12.5,
        fontWeight: '800',
    },
});

