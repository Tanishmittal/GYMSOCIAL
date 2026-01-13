import React from 'react';
import { View, StyleSheet, Image, ViewStyle } from 'react-native';
import { useThemeColor } from '@/hooks/use-theme-color';

interface AvatarProps {
    source: string;
    size?: number;
    showBorder?: boolean;
    borderColor?: string;
    style?: ViewStyle;
}

export function Avatar({
    source,
    size = 40,
    showBorder = false,
    borderColor,
    style
}: AvatarProps) {
    const defaultBorderColor = useThemeColor({}, 'border');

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
            <Image
                source={{ uri: source }}
                style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: size / 2
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        backgroundColor: '#F2F4F7',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
