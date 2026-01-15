import React from 'react';
import { View, StyleSheet, Image, ViewStyle } from 'react-native';
import { useThemeColor } from '@/hooks/use-theme-color';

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
    const defaultBorderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const imageSource = uri ? { uri } : (source ? { uri: source } : null);

    return (
        <View style={[
            styles.container,
            {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: showBorder ? 2 : 0,
                borderColor: borderColor || defaultBorderColor,
            },
            style
        ]}>
            {imageSource && (
                <Image
                    source={imageSource}
                    style={{
                        width: '100%',
                        height: '100%',
                        borderRadius: size / 2
                    }}
                />
            )}
            {isVerified && (
                <View style={[
                    styles.verifiedBadge,
                    {
                        backgroundColor: '#3897f0',
                        borderColor: '#fff',
                        width: size * 0.25,
                        height: size * 0.25,
                        borderRadius: (size * 0.25) / 2,
                    }
                ]}>
                    <IconSymbol name="checkmark.seal.fill" size={size * 0.15} color="#fff" />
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
