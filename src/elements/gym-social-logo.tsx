import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Image, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';

export type LogoSize = 'sm' | 'md' | 'lg' | 'xl' | number;
export type LogoVariant = 'icon' | 'horizontal' | 'stacked';

export interface GymSocialLogoProps {
    /**
     * Size of the logo icon.
     * Presets:
     * - 'sm': 28px
     * - 'md': 40px
     * - 'lg': 56px
     * - 'xl': 72px
     * Or a custom number representing width.
     */
    size?: LogoSize;
    /**
     * Display layout:
     * - 'icon': Only the emblem
     * - 'horizontal': Emblem on left, "GymSocial" on right
     * - 'stacked': Emblem centered on top, "GYMSOCIAL" centered below
     */
    variant?: LogoVariant;
    /**
     * Optional tint for the transparent mark. Defaults to the black app icon.
     */
    color?: string;
    /**
     * Custom color for the text. Defaults to theme text color.
     */
    textColor?: string;
    /**
     * Optional subtitle or tagline in stacked mode (e.g. "FITNESS • COMMUNITY")
     */
    subtitle?: string;
    /**
     * Container style override
     */
    style?: ViewStyle;
    /**
     * Text style override
     */
    textStyle?: TextStyle;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg' | 'xl', number> = {
    sm: 28,
    md: 40,
    lg: 56,
    xl: 76,
};

const BRAND_LOGO = require('@/assets/images/icon.png');

export function GymSocialLogo({
    size = 'md',
    variant = 'icon',
    color,
    textColor,
    subtitle,
    style,
    textStyle,
}: GymSocialLogoProps) {
    const themeTextColor = useThemeColor({}, 'text');
    const themeSecondaryColor = useThemeColor({}, 'secondary');

    const resolvedTextColor = textColor || themeTextColor;

    const iconWidth = typeof size === 'number' ? size : SIZE_MAP[size] || 40;
    const iconHeight = iconWidth;

    const emblem = (
        <Image
            source={color ? require('@/assets/images/brand-logo.png') : BRAND_LOGO}
            accessibilityLabel={variant === 'icon' ? 'GymSocial' : undefined}
            style={{
                width: iconWidth,
                height: iconHeight,
                borderRadius: color ? 0 : iconWidth * 0.2,
                tintColor: color,
            }}
            resizeMode="contain"
        />
    );

    if (variant === 'icon') {
        return (
            <View style={[styles.center, style]}>
                {emblem}
            </View>
        );
    }

    if (variant === 'stacked') {
        const titleFontSize = Math.max(14, iconWidth * 0.32);
        return (
            <View style={[styles.stackedContainer, style]}>
                {emblem}
                <Text
                    style={[
                        styles.stackedTitle,
                        {
                            color: resolvedTextColor,
                            fontSize: titleFontSize,
                            marginTop: iconWidth * 0.2,
                        },
                        textStyle,
                    ]}
                >
                    GYMSOCIAL
                </Text>
                {subtitle ? (
                    <Text
                        style={[
                            styles.stackedSubtitle,
                            { color: themeSecondaryColor, fontSize: Math.max(9, titleFontSize * 0.42) },
                        ]}
                    >
                        {subtitle}
                    </Text>
                ) : null}
            </View>
        );
    }

    // Default 'horizontal'
    const titleFontSize = Math.max(16, iconWidth * 0.45);
    return (
        <View style={[styles.horizontalContainer, style]}>
            {emblem}
            <Text
                style={[
                    styles.horizontalTitle,
                    {
                        color: resolvedTextColor,
                        fontSize: titleFontSize,
                    },
                    textStyle,
                ]}
            >
                GymSocial
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    center: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    horizontalContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    horizontalTitle: {
        fontWeight: '800',
        letterSpacing: -0.5,
    },
    stackedContainer: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    stackedTitle: {
        fontWeight: '900',
        letterSpacing: 4,
        textAlign: 'center',
    },
    stackedSubtitle: {
        fontWeight: '600',
        letterSpacing: 2,
        marginTop: 4,
        textTransform: 'uppercase',
        textAlign: 'center',
    },
});
