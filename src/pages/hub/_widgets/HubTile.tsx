import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

interface HubTileProps {
    icon: string;
    title: string;
    subtitle: string;
    onPress: () => void;
    badge?: string;
    badgeColor?: string;
    iconColor?: string;
    iconBg?: string;
    style?: StyleProp<ViewStyle>;
}

export function HubTile({
    icon,
    title,
    subtitle,
    onPress,
    badge,
    badgeColor,
    iconColor,
    iconBg,
    style
}: HubTileProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const finalIconColor = iconColor || primaryColor;
    const finalIconBg = iconBg || (cardColor === '#121212' ? '#1E1E1E' : '#F2F4F7');

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed, hovered }: any) => [
                styles.tile,
                {
                    backgroundColor: cardColor,
                    borderColor: borderColor,
                    opacity: pressed ? 0.85 : 1,
                    transform: [{ scale: pressed ? 0.985 : 1 }],
                },
                hovered && styles.tileHovered,
                style,
            ]}
        >
            <View style={[styles.iconCircle, { backgroundColor: finalIconBg }]}>
                <IconSymbol name={icon as any} size={22} color={finalIconColor} />
            </View>

            <View style={styles.textContainer}>
                <View style={styles.titleRow}>
                    <ThemedText style={[styles.tileTitle, { color: textColor }]} numberOfLines={1}>
                        {title}
                    </ThemedText>
                    {badge ? (
                        <View style={[styles.badge, badgeColor ? { backgroundColor: badgeColor } : null]}>
                            <ThemedText style={styles.badgeText}>{badge}</ThemedText>
                        </View>
                    ) : null}
                </View>
                <ThemedText style={[styles.tileSubtitle, { color: secondaryText }]} numberOfLines={2}>
                    {subtitle}
                </ThemedText>
            </View>

            <View style={styles.arrowContainer}>
                <IconSymbol name="chevron.right" size={16} color={secondaryText} />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    tile: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        gap: 12,
    },
    tileHovered: {
        borderColor: '#3B82F6',
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    textContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },
    tileTitle: {
        fontSize: 14,
        fontWeight: '600',
    },
    tileSubtitle: {
        fontSize: 12,
        lineHeight: 16,
    },
    badge: {
        backgroundColor: '#2563EB',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    arrowContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: 4,
    },
});

