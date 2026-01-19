import React from 'react';
import { StyleSheet, View, ViewStyle, TextStyle } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from './icon-symbol';

interface BadgeProps {
    label: string;
    icon?: any;
    variant?: 'default' | 'achievement' | 'stat';
    style?: ViewStyle;
}

export function Badge({ label, icon, variant = 'default', style }: BadgeProps) {
    const backgroundColor = useThemeColor({}, variant === 'achievement' ? 'accent' : 'badgeBg');
    const textColor = useThemeColor({}, variant === 'achievement' ? 'background' : 'badgeText');

    return (
        <View style={[
            styles.container,
            { backgroundColor },
            variant === 'achievement' && styles.achievement,
            style
        ]}>
            {icon && (
                <IconSymbol
                    name={icon}
                    size={14}
                    color={textColor}
                    style={styles.icon}
                />
            )}
            <ThemedText style={[styles.text, { color: textColor }]}>
                {label}
            </ThemedText>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        alignSelf: 'flex-start',
    },
    achievement: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    text: {
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    icon: {
        marginRight: 4,
    }
});
