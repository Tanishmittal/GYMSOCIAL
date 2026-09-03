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
    const bkgColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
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
        <View style={styles.wrapper}>
            <View style={[styles.container, { backgroundColor: bkgColor, borderColor }]}>
                <IconSymbol name="magnifyingglass" size={17} color={iconColor} />
                <TextInput
                    placeholder={placeholder || 'Search gyms, workouts, or athletes...'}
                    placeholderTextColor={iconColor}
                    value={value ?? internalValue}
                    onChangeText={handleChange}
                    onSubmitEditing={handleSubmit}
                    returnKeyType="search"
                    style={[styles.input, { color: textColor }]}
                />
                {(value ?? internalValue).length > 0 && (
                    <TouchableOpacity
                        onPress={handleClear}
                        style={styles.clearButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <IconSymbol name="xmark.circle.fill" size={18} color={iconColor} />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        marginTop: 6,
        marginBottom: 8,
    },
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        minHeight: 44,
        borderRadius: 22,
        borderWidth: 1,
    },
    input: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14.5,
        padding: 0,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    clearButton: {
        padding: 4,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

