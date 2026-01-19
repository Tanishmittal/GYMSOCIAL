import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Avatar } from '@/components/ui/avatar';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface StoryCircleProps {
    user?: {
        name: string;
        avatar: string;
    };
    isAddButton?: boolean;
}

export function StoryCircle({ user, isAddButton = false }: StoryCircleProps) {
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'secondary');

    return (
        <TouchableOpacity style={styles.container}>
            <View style={[
                styles.avatarContainer,
                !isAddButton && { borderColor: accentColor, borderWidth: 2 }
            ]}>
                {isAddButton ? (
                    <View style={styles.addButton}>
                        <IconSymbol name="plus.circle.fill" size={24} color={accentColor} />
                    </View>
                ) : (
                    <Avatar source={user!.avatar} size={56} />
                )}
            </View>
            <ThemedText style={[styles.name, { color: textColor }]} numberOfLines={1}>
                {isAddButton ? 'Your Story' : user!.name}
            </ThemedText>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        marginRight: 16,
        width: 72,
    },
    avatarContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 4,
        padding: 2,
    },
    addButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#F2F4F7',
        justifyContent: 'center',
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 1,
        borderColor: '#D0D5DD',
    },
    name: {
        fontSize: 12,
        textAlign: 'center',
    },
});
