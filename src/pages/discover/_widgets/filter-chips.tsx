import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

const FILTER_ICONS: Record<string, string> = {
    All: 'flame.fill',
    Gyms: 'building.2.fill',
    People: 'person.2.fill',
    Workouts: 'figure.run',
    Posts: 'photo.stack.fill',
};

interface FilterChipsProps {
    filters: readonly string[];
    activeFilter: string;
    onSelect: (filter: any) => void;
}

export function FilterChips({ filters, activeFilter, onSelect }: FilterChipsProps) {
    const activeBg = useThemeColor({}, 'primary');
    const activeText = useThemeColor({}, 'background');
    const inactiveBg = useThemeColor({}, 'card');
    const inactiveBorder = useThemeColor({}, 'border');
    const inactiveText = useThemeColor({}, 'secondary');

    const handleSelect = (filter: string) => {
        if (filter !== activeFilter && Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        onSelect(filter);
    };

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.container}
            style={styles.scrollView}
        >
            {filters.map((filter) => {
                const isActive = activeFilter === filter;
                const iconName = FILTER_ICONS[filter];

                return (
                    <Pressable
                        key={filter}
                        onPress={() => handleSelect(filter)}
                        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isActive }}
                        style={[
                            styles.chip,
                            {
                                backgroundColor: isActive ? activeBg : inactiveBg,
                                borderColor: isActive ? activeBg : inactiveBorder,
                            },
                        ]}
                    >
                        <View style={styles.chipInner}>
                            {iconName && (
                                <IconSymbol
                                    name={iconName as any}
                                    size={13}
                                    color={isActive ? activeText : inactiveText}
                                />
                            )}
                            <ThemedText
                                style={[
                                    styles.label,
                                    {
                                        color: isActive ? activeText : inactiveText,
                                        fontWeight: isActive ? '800' : '600',
                                    },
                                ]}
                            >
                                {filter}
                            </ThemedText>
                        </View>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    scrollView: {
        maxHeight: 52,
        marginBottom: 6,
    },
    container: {
        paddingHorizontal: 16,
        paddingVertical: 4,
        gap: 8,
        alignItems: 'center',
    },
    chip: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
        minHeight: 38,
    },
    chipInner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    label: {
        fontSize: 12.5,
        letterSpacing: 0.2,
    },
});

