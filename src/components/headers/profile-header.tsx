import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface ProfileHeaderProps {
    username: string;
}

export function ProfileHeader({ username }: ProfileHeaderProps) {
    const iconColor = useThemeColor({}, 'icon');
    const border = useThemeColor({}, 'border');
    const router = useRouter();

    return (
        <View style={[styles.header, { borderBottomColor: border, borderBottomWidth: 1 }]}>
            <Pressable style={styles.headerLeft} onPress={() => router.back()}>
                <IconSymbol name="chevron.left" size={24} color={iconColor} />
            </Pressable>
            <ThemedText style={styles.username}>{username}</ThemedText>
            <View style={styles.headerRight}>
                <Pressable style={styles.headerIcon} onPress={() => router.push('/notifications')}>
                    <IconSymbol name="bell.fill" size={22} color={iconColor} />
                </Pressable>
                <Pressable style={styles.headerIcon} onPress={() => router.push('/settings')}>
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
