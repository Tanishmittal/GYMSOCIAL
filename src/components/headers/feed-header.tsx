import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@/components/navigation/navigation-context';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';

export function FeedHeader() {
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const iconColor = useThemeColor({}, 'highFive');
    const { toggleSidebar } = useNavigation();
    const router = useRouter();

    const isLargeScreen = Platform.OS === 'web' && width >= 1024;

    // We only show this header on Mobile or when web is in "small screen" mode
    if (isLargeScreen) return null;

    return (
        <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
            <View style={styles.leftSection}>
                {Platform.OS === 'web' && (
                    <TouchableOpacity style={styles.iconButton} onPress={toggleSidebar}>
                        <IconSymbol name="menu" size={22} color={iconColor} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.iconButton}>
                    <IconSymbol name="plus.fill" size={24} color={iconColor} />
                </TouchableOpacity>
            </View>

            <View style={styles.centerSection}>
                <ThemedText style={styles.title}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.rightSection}>
                <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/messages')}>
                    <IconSymbol name="paperplane.fill" size={20} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/notifications')}>
                    <IconSymbol name="bell.fill" size={26} color={iconColor} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F2F2F7',
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    centerSection: {
        flex: 2,
        alignItems: 'center',
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        flex: 1,
    },
    title: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 1,
    },
    iconButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
