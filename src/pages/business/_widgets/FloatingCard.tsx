import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';

export const FloatingCard = ({ title, subtitle, icon, color, style, anim }: any) => {
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <Animated.View style={[
            styles.floatingCard,
            {
                backgroundColor: 'rgba(255,255,255,0.9)',
                borderColor,
                transform: [{
                    translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -15]
                    })
                }]
            },
            style
        ]}>
            <View style={[styles.cardIcon, { backgroundColor: color + '20' }]}>
                <IconSymbol name={icon} size={20} color={color} />
            </View>
            <View>
                <ThemedText type="defaultSemiBold" style={{ fontSize: 13 }}>{title}</ThemedText>
                <ThemedText style={{ fontSize: 11, color: secondaryText }}>{subtitle}</ThemedText>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    floatingCard: {
        position: 'absolute',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        zIndex: 20,
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 15,
        elevation: 8,
        minWidth: 160,
    },
    cardIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
