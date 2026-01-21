import { Avatar } from '@/components/ui/avatar';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface StoryCircleProps {
    user?: {
        name: string;
        avatar: string;
    };
    isAddButton?: boolean;
    onPress?: () => void;
}

export function StoryCircle({ user, isAddButton = false, onPress }: StoryCircleProps) {
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'secondary');

    if (!isAddButton && !user) return null;

    return (
        <TouchableOpacity style={styles.container} onPress={onPress}>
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
