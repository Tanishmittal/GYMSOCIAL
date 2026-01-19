import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

interface FilterChipsProps {
    filters: string[];
    activeFilter: string;
    onSelect: (filter: string) => void;
}

export function FilterChips({ filters, activeFilter, onSelect }: FilterChipsProps) {
    const activeBg = useThemeColor({}, 'primary');
    const inactiveText = useThemeColor({}, 'secondary');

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
