import { MediaImage } from '@/elements/media-image';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Story } from '@/types';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

function ActiveStoryShimmer() {
    const offset = useSharedValue(-52);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        if (reduceMotion) return;
        offset.value = withRepeat(withTiming(52, { duration: 2200, easing: Easing.linear }), -1);
        return () => cancelAnimation(offset);
    }, [reduceMotion, offset]);

    const shimmer = useAnimatedStyle(() => ({
        transform: [{ translateX: offset.value }, { rotate: '24deg' }],
    }));

    if (reduceMotion) return null;

    return (
        <View style={styles.shimmerMask} pointerEvents="none">
            <Animated.View style={[styles.shimmerBand, shimmer]}>
                <LinearGradient
                    colors={['rgba(139,92,246,0)', 'rgba(196,181,253,0.9)', 'rgba(139,92,246,0)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                />
            </Animated.View>
        </View>
    );
}

export interface StoryCircleProps {
    story?: Story;
    user?: {
        name?: string;
        avatar?: string;
    };
    isAddButton?: boolean;
    hasActiveStory?: boolean;
    isSeen?: boolean;
    onPress?: () => void;
    onAddPress?: () => void;
}

export function StoryCircle({
    story,
    user,
    isAddButton = false,
    hasActiveStory = false,
    isSeen = false,
    onPress,
    onAddPress,
}: StoryCircleProps) {
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    const displayUser = story?.user || user;
    if (!isAddButton && !displayUser) return null;

    const displayName = isAddButton ? 'Your Story' : (displayUser?.name || 'Athlete');
    const avatarUrl = displayUser?.avatar;
    const storyImage = story?.imageUrl;
    const showRing = hasActiveStory || (!isAddButton && Boolean(story));

    if (isAddButton) {
        return (
            <View style={[styles.cardContainer, { backgroundColor: cardBg, borderColor }]}>
                <TouchableOpacity
                    style={styles.ownStoryTarget}
                    onPress={onPress}
                    accessibilityRole="button"
                    accessibilityLabel={hasActiveStory ? 'View your story' : 'Add a story'}
                    activeOpacity={0.8}
                >
                    <View style={styles.avatarRing}>
                        <Avatar source={avatarUrl} name={displayName} size={44} />
                        {hasActiveStory && <ActiveStoryShimmer />}
                    </View>
                    <ThemedText style={[styles.cardName, { color: textColor }]} numberOfLines={1}>
                        Your Story
                    </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.plusBadge, { backgroundColor: primaryColor, borderColor: cardBg }]}
                    onPress={onAddPress ?? onPress}
                    accessibilityRole="button"
                    accessibilityLabel="Add a new story"
                    hitSlop={8}
                >
                    <IconSymbol name="plus" size={13} color={cardBg} />
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <TouchableOpacity
            style={[styles.cardContainer, { backgroundColor: cardBg, borderColor }]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={isSeen ? `${displayName}, watched stories` : `${displayName}, unwatched stories`}
            activeOpacity={0.8}
        >
            {storyImage ? (
                <View style={styles.imageCard}>
                    <MediaImage thumbnail source={{ uri: storyImage }} style={styles.storyCover} resizeMode="cover" />
                    <LinearGradient
                        colors={['rgba(0,0,0,0.1)', 'transparent', 'rgba(0,0,0,0.85)']}
                        locations={[0, 0.4, 1]}
                        style={StyleSheet.absoluteFill}
                    />
                    <View
                        style={[
                            styles.avatarMiniWrapper,
                            showRing && { borderColor: isSeen ? secondaryColor : accentColor, borderWidth: 2 },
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
                                ? { borderColor: isSeen ? secondaryColor : accentColor, borderWidth: 2 }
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
    ownStoryTarget: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    avatarRing: {
        borderRadius: 26,
        padding: 2,
    },
    shimmerMask: {
        position: 'absolute',
        top: 2,
        left: 2,
        width: 44,
        height: 44,
        borderRadius: 22,
        overflow: 'hidden',
    },
    shimmerBand: {
        position: 'absolute',
        top: -8,
        left: 8,
        width: 28,
        height: 60,
    },
    plusBadge: {
        position: 'absolute',
        top: 45,
        right: 12,
        width: 22,
        height: 22,
        borderRadius: 11,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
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
