import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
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
    const router = useRouter();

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
                    {person.followersCount || 0} followers
                </ThemedText>
            </View>

            <TouchableOpacity
                style={[
                    styles.followButton,
                    { backgroundColor: '#101828' },
                    fullWidth && styles.followButtonFullWidth
                ]}
                onPress={(e) => {
                    e.stopPropagation();
                    console.log('Follow', person.id);
                }}
            >
                <ThemedText style={styles.followText}>Follow</ThemedText>
            </TouchableOpacity>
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
