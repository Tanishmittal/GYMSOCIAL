import { IconSymbol } from '@/elements/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Platform, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface SearchBarProps {
    placeholder?: string;
    value?: string;
    onChangeText?: (text: string) => void;
    onSubmit?: (query: string) => void;
    onClear?: () => void;
}

export function SearchBar({ placeholder, value, onChangeText, onSubmit, onClear }: SearchBarProps) {
    const router = useRouter();
    const [internalValue, setInternalValue] = useState(value || '');

    const iconColor = useThemeColor({}, 'icon');
    const bkgColor = useThemeColor({}, 'badgeBg');
    const textColor = useThemeColor({}, 'text');

    const handleChange = (text: string) => {
        setInternalValue(text);
        onChangeText?.(text);
    };

    const handleClear = () => {
        setInternalValue('');
        onChangeText?.('');
        onClear?.();
    };

    const handleSubmit = () => {
        const query = value ?? internalValue;
        if (query.trim()) {
            if (onSubmit) {
                onSubmit(query.trim());
            } else {
                router.push({ pathname: '/search', params: { q: query.trim() } });
            }
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: bkgColor }]}>
            <IconSymbol name="magnifyingglass" size={20} color={iconColor} />
            <TextInput
                placeholder={placeholder || "Search gyms, trainers, or workouts"}
                placeholderTextColor={iconColor}
                value={value ?? internalValue}
                onChangeText={handleChange}
                onSubmitEditing={handleSubmit}
                returnKeyType="search"
                style={[styles.input, { color: textColor }]}
            />
            {(value ?? internalValue).length > 0 && (
                <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
                    <IconSymbol name="xmark.circle.fill" size={18} color={iconColor} />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        marginHorizontal: 16,
        marginVertical: 8,
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: 16,
        padding: 0, // Remove default padding on web/android
        ...Platform.select({
            web: { outlineStyle: 'none' }
        })
    } as any,
    clearButton: {
        padding: 4,
    }
});
