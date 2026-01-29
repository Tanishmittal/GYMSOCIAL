import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

interface AvatarButtonProps {
    text?: string;
    onPress?: () => void;
    style?: any;
    primary?: boolean; // For white vs black background logic if needed
}

export function AvatarButton({ text = "BOOK A CALL", onPress, style, primary = false }: AvatarButtonProps) {
    const hoverValue = useSharedValue(0);

    const containerStyle = {
        backgroundColor: primary ? '#FFF' : '#111',
    };

    const textColor = primary ? '#000' : '#FFF';

    const textAnimStyle = useAnimatedStyle(() => ({
        opacity: interpolate(hoverValue.value, [0, 0.4], [1, 0], Extrapolation.CLAMP),
        transform: [
            { translateY: interpolate(hoverValue.value, [0, 1], [0, -40], Extrapolation.CLAMP) }
        ]
    }));

    const avatarsAnimStyle = useAnimatedStyle(() => ({
        opacity: interpolate(hoverValue.value, [0.4, 1], [0, 1], Extrapolation.CLAMP),
        transform: [
            { translateY: interpolate(hoverValue.value, [0, 1], [50, 0], Extrapolation.CLAMP) }
        ]
    }));

    // Border color for avatar varies based on button bg
    const avatarBorderColor = primary ? '#FFF' : '#111';
    // YOU circle bg
    const youBg = primary ? '#111' : '#FFF';
    const youTextValues = primary ? '#FFF' : '#000';

    return (
        <Pressable
            onPress={onPress}
            onHoverIn={() => {
                hoverValue.value = withTiming(1, { duration: 400 }); // Slightly slower for elegance
            }}
            onHoverOut={() => {
                hoverValue.value = withTiming(0, { duration: 400 });
            }}
            style={[styles.container, containerStyle, style]}
        >
            {/* Default Content: Text */}
            <Animated.View style={[styles.content, textAnimStyle]}>
                <Text style={[styles.text, { color: textColor }]}>{text}</Text>
            </Animated.View>

            {/* Hover Content: Avatars */}
            <Animated.View style={[styles.content, styles.avatarContent, avatarsAnimStyle]}>
                <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?q=80&w=100' }}
                    style={[styles.avatar, { borderColor: avatarBorderColor }]}
                />
                <View style={[styles.youAvatar, { backgroundColor: youBg, borderColor: avatarBorderColor }]}>
                    <Text style={[styles.youText, { color: youTextValues }]}>+ YOU</Text>
                </View>
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 56, // Fixed height for animation math
        borderRadius: 100,
        overflow: 'hidden',
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: 180,
    },
    content: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        left: 0,
        top: 0,
    },
    text: {
        fontSize: 13,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    avatarContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: -10, // Overlap
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
    },
    youAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    youText: {
        fontSize: 8,
        fontWeight: '900',
    }
});
