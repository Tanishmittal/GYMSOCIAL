import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Story } from '@/types';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

export interface StoryCircleProps {
    story?: Story;
    user?: {
        name?: string;
        avatar?: string;
    };
    isAddButton?: boolean;
    hasActiveStory?: boolean;
    onPress?: () => void;
    onAddPress?: () => void;
}

export function StoryCircle({
    story,
    user,
    isAddButton = false,
    hasActiveStory = false,
    onPress,
    onAddPress,
}: StoryCircleProps) {
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const displayUser = story?.user || user;
    if (!isAddButton && !displayUser) return null;

    const displayName = isAddButton ? 'Your Story' : (displayUser?.name || 'Athlete');
    const avatarUrl = displayUser?.avatar;
    const storyImage = story?.imageUrl;
    const showRing = hasActiveStory || (!isAddButton && Boolean(story));

    if (isAddButton) {
        return (
            <TouchableOpacity
                style={[styles.cardContainer, { backgroundColor: cardBg, borderColor }]}
                onPress={onPress}
                activeOpacity={0.8}
            >
                <View style={styles.addAvatarWrapper}>
                    <View
                        style={[
                            styles.avatarRing,
                            hasActiveStory
                                ? { borderColor: accentColor, }
                                : { borderColor: 'transparent', },
                        ]}
                    >
                        <Avatar source={avatarUrl} name={displayName} size={44} />
                    </View>
                    <View style={[styles.plusBadge, { backgroundColor: primaryColor }]}>
                        <IconSymbol name="plus" size={13} color="#FFFFFF" />
                    </View>
                </View>
                <ThemedText style={[styles.cardName, { color: textColor }]} numberOfLines={1}>
                    Your Story
                </ThemedText>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity
            style={[styles.cardContainer, { backgroundColor: cardBg, borderColor }]}
            onPress={onPress}
            activeOpacity={0.8}
        >
            {storyImage ? (
                <View style={styles.imageCard}>
                    <Image source={{ uri: storyImage }} style={styles.storyCover} resizeMode="cover" />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.1)', 'transparent', 'rgba(0,0,0,0.85)']}
                        locations={[0, 0.4, 1]}
                        style={StyleSheet.absoluteFillObject}
                    />
                    <View
                        style={[
                            styles.avatarMiniWrapper,
                            showRing && { borderColor: accentColor, borderWidth: 0, elevation: 2, },
                        ]}
                    >
                        <Avatar source={avatarUrl} name={displayName} size={26} />
                    </View>
                    <ThemedText style={styles.cardNameLight} numberOfLines={1}>
                        {displayName}
                    </ThemedText>
                </View>
            ) : (
                <View style={styles.placeholderCard}>
                    <View
                        style={[
                            styles.avatarRing,
                            showRing
                                ? { borderColor: accentColor, borderWidth: 2 }
                                : { borderColor: 'transparent', borderWidth: 2 },
                        ]}
                    >
                        <Avatar source={avatarUrl} name={displayName} size={44} />
                    </View>
                    <ThemedText style={[styles.cardName, { color: textColor }]} numberOfLines={1}>
                        {displayName}
                    </ThemedText>
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    cardContainer: {
        width: 78,
        height: 102,
        borderRadius: 20,
        overflow: 'hidden',
        marginRight: 10,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 0,
    },
    addAvatarWrapper: {
        position: 'relative',
        marginBottom: 6,
    },
    avatarRing: {
        borderRadius: 26,
        padding: 2,
    },
    plusBadge: {
        position: 'absolute',
        bottom: -2,
        right: -2,
        width: 22,
        height: 22,
        borderRadius: 11,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    cardName: {
        fontSize: 11,
        fontWeight: '600',
        textAlign: 'center',
        paddingHorizontal: 4,
    },
    cardNameLight: {
        fontSize: 11,
        fontWeight: '700',
        color: '#FFFFFF',
        position: 'absolute',
        bottom: 8,
        left: 6,
        right: 6,
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    imageCard: {
        width: '100%',
        height: '100%',
        position: 'relative',
    },
    storyCover: {
        width: '100%',
        height: '100%',
    },
    avatarMiniWrapper: {
        position: 'absolute',
        top: 6,
        left: 6,
        borderRadius: 16,
    },
    placeholderCard: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 6,
    },
});
