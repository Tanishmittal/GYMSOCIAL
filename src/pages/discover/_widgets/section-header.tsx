import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface SectionHeaderProps {
    title: string;
    onSeeAll?: () => void;
    actionLabel?: string;
}

export function SectionHeader({ title, onSeeAll, actionLabel = 'See All' }: SectionHeaderProps) {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const badgeBg = useThemeColor({}, 'badgeBg');

    return (
        <View style={styles.container}>
            <View style={styles.leftGroup}>
                <View style={[styles.dot, { backgroundColor: accentColor }]} />
                <ThemedText style={[styles.title, { color: textColor }]}>
                    {title}
                </ThemedText>
            </View>

            {onSeeAll && (
                <TouchableOpacity
                    onPress={onSeeAll}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
                    style={[styles.actionPill, { backgroundColor: badgeBg }]}
                >
                    <ThemedText style={[styles.actionText, { color: secondaryColor }]}>
                        {actionLabel}
                    </ThemedText>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        marginTop: 18,
        marginBottom: 12,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    leftGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flex: 1,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    title: {
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    actionPill: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 14,
        minHeight: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.3,
    },
});

