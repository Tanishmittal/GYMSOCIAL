import React from 'react';
import { StyleSheet, ScrollView, Pressable, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';

interface FilterChipsProps {
    filters: string[];
    activeFilter: string;
    onSelect: (filter: string) => void;
}

export function FilterChips({ filters, activeFilter, onSelect }: FilterChipsProps) {
    const activeBg = useThemeColor({}, 'primary');
    const activeText = useThemeColor({}, 'background');
    const inactiveBg = useThemeColor({}, 'card');
    const inactiveText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.container}
        >
            {filters.map((filter) => {
                const isActive = activeFilter === filter;
                return (
                    <Pressable
                        key={filter}
                        onPress={() => onSelect(filter)}
                        style={styles.chip}
                    >
                        <ThemedText style={[
                            styles.label,
                            {
                                color: isActive ? activeBg : inactiveText,
                                fontWeight: isActive ? 'bold' : '500',
                            }
                        ]}>
                            {filter}
                        </ThemedText>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        paddingBottom: 16,
        width: '100%',
    },
    chip: {
        flexGrow: 1,
        alignItems: 'center',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
    },
});
