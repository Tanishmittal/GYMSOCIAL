import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { SocialService } from '@/services/social.service';
import { Profile } from '@/types';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface PersonCardProps {
    person: Profile;
    fullWidth?: boolean;
}

export function PersonCard({ person, fullWidth }: PersonCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');
    const router = useRouter();

    const { user: authUser } = useAuth();
    const currentUserId = authUser?.id;
    const isSelf = currentUserId === person.id;

    const [isFollowing, setIsFollowing] = React.useState(false);
    const [followersCount, setFollowersCount] = React.useState(person.followersCount || 0);

    React.useEffect(() => {
        setFollowersCount(person.followersCount || 0);
    }, [person.followersCount]);

    React.useEffect(() => {
        let isMounted = true;
        if (person.id && !isSelf) {
            SocialService.isFollowing(person.id).then((status) => {
                if (isMounted) setIsFollowing(status);
            });
        }
        return () => { isMounted = false; };
    }, [person.id, isSelf]);

    const handleFollow = async (e: any) => {
        e.stopPropagation();
        if (!currentUserId || isSelf) return;

        const wasFollowing = isFollowing;
        const prevCount = followersCount;
        const newCount = wasFollowing ? Math.max(0, followersCount - 1) : followersCount + 1;

        setIsFollowing(!wasFollowing);
        setFollowersCount(newCount);

        const { isFollowing: newState, error } = await SocialService.toggleFollow(person.id);
        if (error) {
            setIsFollowing(wasFollowing);
            setFollowersCount(prevCount);
        } else {
            setIsFollowing(newState);
        }
    };

    const handlePress = () => {
        const path = person.isTrainer ? '/trainer/[id]' : '/user/[id]';
        router.push({ pathname: path as any, params: { id: person.id } });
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
            <View style={styles.avatarContainer}>
                <Image
                    source={{ uri: person.avatar }}
                    style={[styles.avatar, fullWidth && styles.avatarFullWidth]}
                />
                {person.isVerified && (
                    <View style={styles.verifiedBadge}>
                        <IconSymbol name="checkmark.seal.fill" size={14} color={primaryColor} />
                    </View>
                )}
            </View>

            <View style={fullWidth ? styles.textContainer : { alignItems: 'center', width: '100%' }}>
                <ThemedText numberOfLines={1} style={[styles.name, fullWidth && { textAlign: 'left' }]}>
                    {person.name}
                </ThemedText>

                {person.isTrainer ? (
                    <View style={{ alignItems: fullWidth ? 'flex-start' : 'center' }}>
                        <ThemedText numberOfLines={1} style={[styles.subText, { color: secondaryColor }]}>
                            {person.specialty || 'Trainer'}
                        </ThemedText>
                        <View style={[styles.expertBadge, { backgroundColor: primaryColor + '15' }]}>
                            <ThemedText style={[styles.ratingText, { color: primaryColor }]}>
                                Trainer
                            </ThemedText>
                        </View>
                    </View>
                ) : null}

                <ThemedText numberOfLines={1} style={[styles.subText, { color: secondaryColor, marginTop: 4 }]}>
                    {followersCount} followers
                </ThemedText>
            </View>

            {!isSelf && (
                <TouchableOpacity
                    style={[
                        styles.followButton,
                        { backgroundColor: isFollowing ? badgeBg : primaryColor },
                        fullWidth && styles.followButtonFullWidth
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
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        marginRight: 12,
        justifyContent: 'space-between',
        minHeight: 200,
    },
    fullWidth: {
        width: '100%',
        marginRight: 0,
        marginBottom: 12,
        flexDirection: 'row',
        padding: 12,
        minHeight: 80,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 12,
    },
    avatar: {
        width: 75,
        height: 75,
        borderRadius: 37.5,
        backgroundColor: '#F2F4F7',
    },
    avatarFullWidth: {
        width: 50,
        height: 50,
        borderRadius: 25,
        marginBottom: 0,
    },
    verifiedBadge: {
        position: 'absolute',
        right: -2,
        bottom: 2,
        backgroundColor: 'white',
        borderRadius: 10,
        padding: 1,
    },
    textContainer: {
        flex: 1,
        marginLeft: 12,
        justifyContent: 'center',
    },
    name: {
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 2,
    },
    subText: {
        fontSize: 12,
        textAlign: 'center',
        marginBottom: 6,
    },
    expertBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    ratingText: {
        fontSize: 11,
        fontWeight: 'bold',
    },
    followButton: {
        width: '100%',
        paddingVertical: 8,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 8,
    },
    followButtonFullWidth: {
        width: 80,
        marginTop: 0,
        marginLeft: 12,
    },
    followText: {
        color: 'white',
        fontSize: 13,
        fontWeight: 'bold',
    },
});
