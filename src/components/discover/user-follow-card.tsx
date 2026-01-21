import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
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
    const router = useRouter();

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
                <ThemedText style={[styles.mutuals, { color: secondaryColor }, fullWidth && { textAlign: 'left', marginBottom: 0 }]}>
                    {user.mutualCount} mutual friends
                </ThemedText>
            </View>
            <TouchableOpacity
                style={[
                    styles.followButton,
                    { backgroundColor: '#101828' },
                    fullWidth && { width: 100, marginBottom: 0 }
                ]}
                onPress={(e) => {
                    e.stopPropagation();
                    console.log('Follow', user.id);
                }}
            >
                <ThemedText style={styles.followText}>Follow</ThemedText>
            </TouchableOpacity>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 160,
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
