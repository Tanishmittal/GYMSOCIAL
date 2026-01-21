import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';

interface AuthButtonProps {
    onPress: () => void;
    title: string;
    variant?: 'primary' | 'secondary' | 'outline' | 'social';
    icon?: string;
    loading?: boolean;
    disabled?: boolean;
    style?: ViewStyle;
}

export function AuthButton({
    onPress,
    title,
    variant = 'primary',
    icon,
    loading = false,
    disabled = false,
    style
}: AuthButtonProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    const getBgColor = () => {
        if (variant === 'primary') return accentColor;
        if (variant === 'secondary') return cardBg;
        if (variant === 'outline') return 'transparent';
        if (variant === 'social') return cardBg;
        return accentColor;
    };

    const getTextColor = () => {
        if (variant === 'primary') return '#FFF';
        if (variant === 'outline') return accentColor;
        return textColor;
    };

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled || loading}
            style={[
                styles.button,
                { backgroundColor: getBgColor() },
                variant === 'outline' && { borderWidth: 1, borderColor: accentColor },
                variant === 'social' && { borderWidth: 1, borderColor },
                disabled && { opacity: 0.5 },
                style
            ]}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'primary' ? '#FFF' : accentColor} />
            ) : (
                <>
                    {icon && (
                        <IconSymbol
                            name={icon as any}
                            size={20}
                            color={variant === 'primary' ? '#FFF' : textColor}
                            style={styles.icon}
                        />
                    )}
                    <ThemedText style={[styles.text, { color: getTextColor() }]}>
                        {title}
                    </ThemedText>
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        height: 56,
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        marginVertical: 8,
    },
    text: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    icon: {
        marginRight: 12,
    }
});
