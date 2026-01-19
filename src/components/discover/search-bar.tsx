import React from 'react';
import { StyleSheet, View, TextInput, Platform } from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

interface SearchBarProps {
    placeholder?: string;
    value?: string;
    onChangeText?: (text: string) => void;
}

export function SearchBar({ placeholder, value, onChangeText }: SearchBarProps) {
    const iconColor = useThemeColor({}, 'icon');
    const bkgColor = useThemeColor({}, 'badgeBg');
    const textColor = useThemeColor({}, 'text');

    return (
        <View style={[styles.container, { backgroundColor: bkgColor }]}>
            <IconSymbol name="magnifyingglass" size={20} color={iconColor} />
            <TextInput
                placeholder={placeholder || "Search gyms, trainers, or workouts"}
                placeholderTextColor={iconColor}
                value={value}
                onChangeText={onChangeText}
                style={[styles.input, { color: textColor }]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        marginHorizontal: 16,
        marginVertical: 12,
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: 16,
        padding: 0, // Remove default padding on web/android
        outlineStyle: 'none', // Web specific
    } as any,
});
