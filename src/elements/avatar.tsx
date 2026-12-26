import { MediaImage } from '@/elements/media-image';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useState } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { IconSymbol } from './icon-symbol';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;

const SIZE_MAP: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', number> = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 56,
    xl: 80,
};

export interface AvatarProps {
    source?: string;
    uri?: string;
    name?: string;
    size?: AvatarSize;
    showBorder?: boolean;
    borderColor?: string;
    style?: ViewStyle;
    isVerified?: boolean;
    isOnline?: boolean;
    onlineBadgeBorderColor?: string;
}

function getInitials(name?: string): string {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
        return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({
    source,
    uri,
    name,
    size = 'md',
    showBorder = false,
    borderColor,
    style,
    isVerified = false,
    isOnline = false,
    onlineBadgeBorderColor,
}: AvatarProps) {
    const [imageError, setImageError] = useState(false);

    const defaultBorderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const primaryColor = useThemeColor({}, 'primary');
    const placeholderBg = useThemeColor({}, 'badgeBg');
    const cardBg = useThemeColor({}, 'card');

    const numericSize = typeof size === 'number' ? size : (SIZE_MAP[size] || 40);
    const imageUri = uri || source;
    const initials = getInitials(name);

    // Reset error state when source changes
    const [previousImageUri, setPreviousImageUri] = useState(imageUri);
    if (previousImageUri !== imageUri) {
        setPreviousImageUri(imageUri);
        setImageError(false);
    }

    const hasValidImage = imageUri && !imageError && imageUri.trim().length > 0;

    return (
        <View
            style={[
                styles.container,
                {
                    width: numericSize,
                    height: numericSize,
                    borderRadius: numericSize / 2,
                    borderWidth: showBorder ? 2 : 0,
                    borderColor: borderColor || defaultBorderColor,
                    backgroundColor: placeholderBg,
                },
                style,
            ]}
        >
            {hasValidImage ? (
                <MediaImage thumbnail={numericSize <= 64}
                    source={{ uri: imageUri }}
                    style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: numericSize / 2,
                    }}
                    onError={() => {
                        setImageError(true);
                    }}
                />
            ) : initials ? (
                <Text
                    style={[
                        styles.initialsText,
                        {
                            fontSize: Math.max(10, Math.floor(numericSize * 0.38)),
                            color: secondaryColor,
                        },
                    ]}
                >
                    {initials}
                </Text>
            ) : (
                <IconSymbol
                    name="person.fill"
                    size={numericSize * 0.55}
                    color={secondaryColor}
                />
            )}

            {isVerified && (
                <View
                    style={[
                        styles.verifiedBadge,
                        {
                            backgroundColor: primaryColor,
                            borderColor: cardBg,
                            width: Math.max(14, numericSize * 0.3),
                            height: Math.max(14, numericSize * 0.3),
                            borderRadius: Math.max(14, numericSize * 0.3) / 2,
                        },
                    ]}
                >
                    <IconSymbol
                        name="checkmark.seal.fill"
                        size={Math.max(10, numericSize * 0.2)}
                        color="#FFFFFF"
                    />
                </View>
            )}

            {isOnline && !isVerified && (
                <View
                    style={[
                        styles.onlineBadge,
                        {
                            backgroundColor: '#12B76A',
                            borderColor: onlineBadgeBorderColor || cardBg,
                            width: Math.max(8, numericSize * 0.25),
                            height: Math.max(8, numericSize * 0.25),
                            borderRadius: Math.max(8, numericSize * 0.25) / 2,
                        },
                    ]}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    initialsText: {
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: -1,
        right: -1,
        borderWidth: 1.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    onlineBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        borderWidth: 2,
    },
});
