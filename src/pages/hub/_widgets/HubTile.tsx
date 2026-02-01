import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

export function HubTile({ icon, title, subtitle, onPress, style }: any) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <TouchableOpacity
            style={[styles.tile, { backgroundColor: cardColor, borderColor }, style]}
            onPress={onPress}
        >
            <View style={styles.iconCircle}>
                <IconSymbol name={icon} size={28} color={primaryColor} />
            </View>
            <View style={styles.textContainer}>
                <ThemedText type="defaultSemiBold" style={styles.tileTitle}>{title}</ThemedText>
                <ThemedText style={[styles.tileSubtitle, { color: secondaryText }]}>{subtitle}</ThemedText>
            </View>
            <View style={styles.arrowContainer}>
                <IconSymbol name="chevron.right" size={20} color={secondaryText} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    tile: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        gap: 16,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#F2F4F7',
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        flex: 1,
    },
    tileTitle: {
        fontSize: 16,
        marginBottom: 4,
    },
    tileSubtitle: {
        fontSize: 13,
    },
    arrowContainer: {
        justifyContent: 'center',
    },
});
