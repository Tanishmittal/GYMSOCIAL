import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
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
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={[
            styles.container,
            { backgroundColor, borderColor },
            variant === 'achievement' && styles.achievement,
            style
        ]}>
            {icon && (
                <IconSymbol
                    name={icon}
                    size={13}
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
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        alignSelf: 'flex-start',
    },
    achievement: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderWidth: 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 3,
    },
    text: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    icon: {
        marginRight: 4,
    }
});
