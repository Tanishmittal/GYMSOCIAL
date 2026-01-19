import React from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

interface PostHeaderProps {
    onClose?: () => void;
    onPost?: () => void;
}

export function PostHeader({ onClose, onPost }: PostHeaderProps) {
    const textColor = useThemeColor({}, 'text');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <View style={[styles.header, { borderBottomColor: border, borderBottomWidth: 1 }]}>
            <Pressable style={styles.closeButton} onPress={onClose}>
                <IconSymbol name="xmark" size={20} color={textColor} />
            </Pressable>
            <ThemedText style={[styles.headerTitle, { color: textColor }]}>Create New Post</ThemedText>
            <Pressable style={[styles.postButton, { backgroundColor: accentColor }]} onPress={onPost}>
                <ThemedText style={styles.postButtonText}>Draft</ThemedText>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
    },
    closeButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    postButton: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    postButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
});
