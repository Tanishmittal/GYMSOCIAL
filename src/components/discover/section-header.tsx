import React from 'react';
import { StyleSheet, View, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface SectionHeaderProps {
    title: string;
    onSeeAll?: () => void;
    actionLabel?: string;
}

export function SectionHeader({ title, onSeeAll, actionLabel = "See All" }: SectionHeaderProps) {
    const tint = useThemeColor({}, 'tint');

    return (
        <View style={styles.container}>
            <ThemedText type="subtitle" style={styles.title}>{title}</ThemedText>
            <View style={styles.spacer} />
            {onSeeAll && (
                <TouchableOpacity onPress={onSeeAll}>
                    <ThemedText style={[styles.action, { color: '#131415ff' }]}>{actionLabel}</ThemedText>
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
        marginTop: 24,
        marginBottom: 16,
    },
    title: {
        fontWeight: 'bold',
    },
    spacer: {
        flex: 1,
    },
    action: {
        fontSize: 14,
        fontWeight: '600',
    },
});
