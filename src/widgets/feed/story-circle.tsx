import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface StoryCircleProps {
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
    user,
    isAddButton = false,
    hasActiveStory = false,
    onPress,
    onAddPress,
}: StoryCircleProps) {
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'background');

    if (!isAddButton && !user) return null;

    const showRing = hasActiveStory || (!isAddButton && Boolean(user));

    return (
        <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <View
                style={[
                    styles.avatarContainer,
                    showRing ? { borderColor: accentColor, borderWidth: 2 } : { borderColor: 'transparent', borderWidth: 2 },
                ]}
            >
                <Avatar
                    source={user?.avatar}
                    name={user?.name}
                    size={56}
                />

                {isAddButton && (
                    <View style={styles.centerOverlay} pointerEvents="none">
                        <View style={[styles.centerPlusBadge, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
                            <IconSymbol name="plus" size={18} color="#FFFFFF" />
                        </View>
                    </View>
                )}
            </View>
            <ThemedText style={[styles.name, { color: textColor }]} numberOfLines={1}>
                {isAddButton ? 'Your Story' : (user?.name || 'User')}
            </ThemedText>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        width: 72,
    },
    avatarContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
        padding: 2,
        position: 'relative',
    },
    centerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerPlusBadge: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
    },
    name: {
        fontSize: 12,
        textAlign: 'center',
    },
});

