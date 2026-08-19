import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { FollowableUser } from '@/types';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface UserFollowCardProps {
    user: FollowableUser;
    fullWidth?: boolean;
}

export function UserFollowCard({ user, fullWidth }: UserFollowCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');
    const router = useRouter();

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
        e.stopPropagation();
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

    const handlePress = () => {
        router.push({ pathname: '/user/[id]', params: { id: user.id } });
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            style={[
                styles.container,
                { backgroundColor: cardBg, borderColor },
                fullWidth && styles.fullWidth
            ]}
        >
            <Image
                source={{ uri: user.avatar }}
                style={[styles.avatar, fullWidth && styles.avatarFullWidth]}
            />
            <View style={fullWidth ? styles.textContainer : { alignItems: 'center' }}>
                <ThemedText style={[styles.name, fullWidth && { textAlign: 'left' }]}>{user.name}</ThemedText>
                {user.mutualCount ? (
                    <ThemedText style={[styles.mutuals, { color: secondaryColor }, fullWidth && { textAlign: 'left', marginBottom: 0 }]}>
                        {user.mutualCount} mutual friends
                    </ThemedText>
                ) : null}
            </View>
            {!isSelf && (
                <TouchableOpacity
                    style={[
                        styles.followButton,
                        { backgroundColor: isFollowing ? badgeBg : primaryColor },
                        fullWidth && { width: 100, marginBottom: 0 }
                    ]}
                    onPress={handleFollow}
                >
                    <ThemedText style={[styles.followText, isFollowing && { color: badgeText }]}>
                        {isFollowing ? 'Following' : 'Follow'}
                    </ThemedText>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 150,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        marginRight: 12,
    },
    fullWidth: {
        width: '100%',
        marginRight: 0,
        marginBottom: 12,
        flexDirection: 'row',
        padding: 12,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        marginBottom: 12,
    },
    avatarFullWidth: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginBottom: 0,
        marginRight: 12,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    name: {
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    mutuals: {
        fontSize: 11,
        marginBottom: 12,
        textAlign: 'center',
    },
    followButton: {
        width: '100%',
        paddingVertical: 8,
        borderRadius: 20,
        alignItems: 'center',
    },
    followText: {
        color: 'white',
        fontSize: 13,
        fontWeight: 'bold',
    },
});
