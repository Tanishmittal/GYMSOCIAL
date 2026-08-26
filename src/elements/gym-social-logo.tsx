import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';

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
     * Custom color for the logo mark. Defaults to theme text color.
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

    const resolvedColor = color || themeTextColor;
    const resolvedTextColor = textColor || themeTextColor;

    const iconWidth = typeof size === 'number' ? size : SIZE_MAP[size] || 40;
    const iconHeight = iconWidth * 0.5; // Aspect ratio 2:1 for the barbell emblem

    const emblem = (
        <Svg
            width={iconWidth}
            height={iconHeight}
            viewBox="0 0 100 50"
            fill="none"
        >
            {/* Center Barbell Bar */}
            <Rect
                x="14"
                y="23.5"
                width="72"
                height="3"
                rx="1.5"
                fill={resolvedColor}
            />

            {/* Interlocking Social Community Rings */}
            <Circle
                cx="43"
                cy="25"
                r="15"
                stroke={resolvedColor}
                strokeWidth="3.2"
                fill="none"
            />
            <Circle
                cx="57"
                cy="25"
                r="15"
                stroke={resolvedColor}
                strokeWidth="3.2"
                fill="none"
            />

            {/* Left Weight Plates */}
            <Rect x="15" y="22" width="3" height="6" rx="1" fill={resolvedColor} />
            <Rect x="19" y="8" width="4.5" height="34" rx="2" fill={resolvedColor} />
            <Rect x="25" y="12.5" width="4.5" height="25" rx="2" fill={resolvedColor} />
            <Rect x="30.5" y="20.5" width="2.5" height="9" rx="1" fill={resolvedColor} />

            {/* Right Weight Plates */}
            <Rect x="67" y="20.5" width="2.5" height="9" rx="1" fill={resolvedColor} />
            <Rect x="70.5" y="12.5" width="4.5" height="25" rx="2" fill={resolvedColor} />
            <Rect x="76.5" y="8" width="4.5" height="34" rx="2" fill={resolvedColor} />
            <Rect x="82" y="22" width="3" height="6" rx="1" fill={resolvedColor} />
        </Svg>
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
