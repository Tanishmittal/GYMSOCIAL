import React from 'react';
import { StyleSheet, View, Pressable } from 'react-native';
import { ThemedText } from '../themed-text';
import { IconSymbol } from '../ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

interface ProfileHeaderProps {
    username: string;
}

export function ProfileHeader({ username }: ProfileHeaderProps) {
    const iconColor = useThemeColor({}, 'icon');
    const border = useThemeColor({}, 'border');

    return (
        <View style={[styles.header, { borderBottomColor: border, borderBottomWidth: 1 }]}>
            <Pressable style={styles.headerLeft}>
                <IconSymbol name="chevron.left" size={24} color={iconColor} />
            </Pressable>
            <ThemedText style={styles.username}>{username}</ThemedText>
            <View style={styles.headerRight}>
                <Pressable style={styles.headerIcon}>
                    <IconSymbol name="bell.fill" size={22} color={iconColor} />
                </Pressable>
                <Pressable style={styles.headerIcon}>
                    <IconSymbol name="ellipsis" size={22} color={iconColor} />
                </Pressable>
            </View>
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
    headerLeft: {
        width: 40,
    },
    username: {
        fontSize: 17,
        fontWeight: '700',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        width: 80,
        justifyContent: 'flex-end',
    },
    headerIcon: {
        marginLeft: 16,
    },
});
