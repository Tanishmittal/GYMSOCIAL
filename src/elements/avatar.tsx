import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useState } from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';

import { IconSymbol } from './icon-symbol';

interface AvatarProps {
    source?: string;
    uri?: string;
    size?: number;
    showBorder?: boolean;
    borderColor?: string;
    style?: ViewStyle;
    isVerified?: boolean;
}

export function Avatar({
    source,
    uri,
    size = 40,
    showBorder = false,
    borderColor,
    style,
    isVerified = false
}: AvatarProps) {
    const [imageError, setImageError] = useState(false);

    const defaultBorderColor = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');
    const placeholderBg = useThemeColor({}, 'badgeBg');

    const imageUri = uri || source;

    // Reset error state when source changes
    React.useEffect(() => {
        setImageError(false);
    }, [imageUri]);

    return (
        <View style={[
            styles.container,
            {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: showBorder ? 2 : 0,
                borderColor: borderColor || defaultBorderColor,
                backgroundColor: placeholderBg,
            },
            style
        ]}>
            {imageUri && !imageError ? (
                <Image
                    source={{ uri: imageUri }}
                    style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: size / 2,
                    }}
                    onError={() => {
                        setImageError(true);
                    }}
                />
            ) : (
                <IconSymbol
                    name="person.fill"
                    size={size * 0.6}
                    color={secondaryColor}
                />
            )}
            {isVerified && (
                <View style={[
                    styles.verifiedBadge,
                    {
                        backgroundColor: secondaryColor,
                        borderColor: defaultBorderColor,
                        width: size * 0.25,
                        height: size * 0.25,
                        borderRadius: (size * 0.25) / 2,
                    }
                ]}>
                    <IconSymbol name="checkmark.seal.fill" size={size * 0.15} color="#FFFFFF" />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#F2F4F7',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    verifiedBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
