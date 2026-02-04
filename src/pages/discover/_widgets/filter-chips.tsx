import { ThemedText } from '@/elements/themed-text';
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
            style={{ height: 48, flexGrow: 0 }}
        >
            {filters.map((filter) => {
                const isActive = activeFilter === filter;
                return (
                    <Pressable
                        key={filter}
                        onPress={() => onSelect(filter)}
                        style={[
                            styles.chip,
                            isActive && { backgroundColor: activeBg + '15' } // 15 is ~8% opacity
                        ]}
                    >
                        <ThemedText style={[
                            styles.label,
                            {
                                color: isActive ? activeBg : inactiveText,
                                fontWeight: isActive ? 'bold' : '600',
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
        paddingBottom: 4,
        gap: 12,
    },
    chip: {
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
    },
});
