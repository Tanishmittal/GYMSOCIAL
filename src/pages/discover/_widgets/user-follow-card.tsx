import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { FollowableUser } from '@/types';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface UserFollowCardProps {
    user: FollowableUser;
    fullWidth?: boolean;
}

export function UserFollowCard({ user, fullWidth }: UserFollowCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');

    const { user: authUser } = useAuth();
    const currentUserId = authUser?.id;
    const isSelf = currentUserId === user.id;

    const [isFollowing, setIsFollowing] = React.useState(false);

    React.useEffect(() => {
        let isMounted = true;
        if (user.id && !isSelf) {
            SocialService.isFollowing(user.id).then((status) => {
                if (isMounted) setIsFollowing(status);
            });
        }
        return () => { isMounted = false; };
    }, [user.id, isSelf]);

    const handleFollow = async (e: any) => {
        e?.stopPropagation?.();
        if (!currentUserId || isSelf) return;

        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(user.id);
        if (error) {
            setIsFollowing(wasFollowing);
        } else {
            setIsFollowing(newState);
        }
    };

    const followButton = !isSelf ? (
        <TouchableOpacity
            style={[
                styles.followButton,
                { backgroundColor: isFollowing ? badgeBg : primaryColor },
                fullWidth && styles.followButtonFullWidth,
            ]}
            onPress={handleFollow}
        >
            <ThemedText style={[styles.followText, isFollowing && { color: badgeText }]}>
                {isFollowing ? 'Following' : 'Follow'}
            </ThemedText>
        </TouchableOpacity>
    ) : null;

    const subtitleText = user.mutualCount ? `${user.mutualCount} mutual friends` : undefined;

    if (fullWidth) {
        return (
            <View style={[styles.fullWidthWrapper, { backgroundColor: cardBg, borderColor }]}>
                <UserIdentity
                    user={{
                        id: user.id,
                        name: user.name,
                        avatar: user.avatar,
                        isTrainer: user.isTrainer,
                    }}
                    size={50}
                    subtitle={subtitleText}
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
                id: user.id,
                name: user.name,
                avatar: user.avatar,
                isTrainer: user.isTrainer,
            }}
            size="xl"
            subtitle={subtitleText}
            bottomAction={followButton}
            style={styles.cardContainer}
        />
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        width: 150,
        marginRight: 12,
    },
    fullWidthWrapper: {
        width: '100%',
        marginBottom: 12,
        borderRadius: 16,
        borderWidth: 1,
        padding: 12,
    },
    fullWidthIdentity: {
        flex: 1,
    },
    followButton: {
        width: '100%',
        paddingVertical: 8,
        borderRadius: 20,
        alignItems: 'center',
    },
    followButtonFullWidth: {
        width: 90,
        paddingVertical: 6,
    },
    followText: {
        color: 'white',
        fontSize: 13,
        fontWeight: 'bold',
    },
});

