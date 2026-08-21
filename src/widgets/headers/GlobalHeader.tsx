import { BREAKPOINTS } from '@/constants/layout';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useNavigation } from '@/ui-state/navigation-context';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function GlobalHeader() {
    const { width } = useWindowDimensions();
    const isDesktop = width >= BREAKPOINTS.DESKTOP;

    if (isDesktop && Platform.OS === 'web') {
        return <DesktopHeader />;
    }

    return <MobileHeader />;
}

function DesktopHeader() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const iconColor = useThemeColor({}, 'icon');
    const tintColor = useThemeColor({}, 'tint');
    const { setChatOpen } = useNavigation();
    const placeholderColor = '#8E8E93';

    return (
        <View style={[styles.desktopContainer, { backgroundColor, borderBottomColor: borderColor }]}>
            <View style={styles.leftSection}>
                <ThemedText style={styles.brandText}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.centerSection}>
                <View style={[styles.searchContainer, { backgroundColor: '#F2F4F7' }]}>
                    <IconSymbol name="search" size={20} color={placeholderColor} />
                    <TextInput
                        placeholder="Search trainers, gyms, or workouts..."
                        placeholderTextColor={placeholderColor}
                        style={styles.desktopSearchInput}
                    />
                </View>
            </View>

            <View style={styles.rightSection}>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => router.push('/(tabs)/post')}
                    accessibilityLabel="Create Post"
                >
                    <IconSymbol name="plus.circle.fill" size={22} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => setChatOpen(true)}>
                    <IconSymbol name="paperplane.fill" size={20} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/notifications')}>
                    <IconSymbol name="bell.fill" size={24} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.userBadge} onPress={() => router.push('/profile')}>
                    <View style={[styles.avatarPlaceholder, { backgroundColor: tintColor }]} />
                    {width > 1200 && <ThemedText style={styles.userName}>Marcus Rivera</ThemedText>}
                </TouchableOpacity>
            </View>
        </View>
    );
}

function MobileHeader() {
    const width = useWindowDimensions().width;
    const insets = useSafeAreaInsets();
    const iconColor = useThemeColor({}, 'highFive');
    const backgroundColor = useThemeColor({}, 'background');
    const borderColor = useThemeColor({}, 'border');
    const { toggleSidebar } = useNavigation();
    const router = useRouter();

    return (
        <View style={[styles.mobileContainer, { paddingTop: insets.top + 10, backgroundColor, borderBottomColor: borderColor }]}>
            <View style={styles.leftSectionMobile}>
                {Platform.OS === 'web' && (
                    <TouchableOpacity style={styles.iconButton} onPress={toggleSidebar}>
                        <IconSymbol name="menu" size={22} color={iconColor} />
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/hub')}>
                    <IconSymbol name="square.grid.2x2.fill" size={24} color={iconColor} />
                </TouchableOpacity>
            </View>

            <View style={styles.centerSectionMobile}>
                <ThemedText style={styles.brandTextMobile}>GYMSOCIAL</ThemedText>
            </View>

            <View style={styles.rightSectionMobile}>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => router.push('/(tabs)/post')}
                    accessibilityLabel="Create Post"
                    accessibilityRole="button"
                >
                    <IconSymbol name="plus.circle.fill" size={24} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => router.push('/messages')}
                    accessibilityLabel="Messages"
                    accessibilityRole="button"
                >
                    <IconSymbol name="paperplane.fill" size={20} color={iconColor} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.iconButton}
                    onPress={() => router.push('/notifications')}
                    accessibilityLabel="Notifications"
                    accessibilityRole="button"
                >
                    <IconSymbol name="bell.fill" size={24} color={iconColor} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    desktopContainer: {
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 0,
        borderBottomWidth: 1,
        backgroundColor: '#fff',
    },
    mobileContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingBottom: 12,
        borderBottomWidth: 1,
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        width: 150,
    },
    leftSectionMobile: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    brandText: {
        fontSize: 22,
        fontWeight: '900',
        letterSpacing: 1,
    },
    brandTextMobile: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 1,
    },
    centerSection: {
        flex: 1,
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    centerSectionMobile: {
        flex: 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        maxWidth: 500,
        height: 40,
        paddingHorizontal: 12,
        borderRadius: 10,
    },
    desktopSearchInput: {
        flex: 1,
        marginLeft: 8,
        fontSize: 14,
        outlineStyle: 'none',
    } as any,
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 6,
    },
    rightSectionMobile: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        flex: 1,
    },
    iconButton: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 4,
    },
    userBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 16,
        paddingLeft: 16,
        borderLeftWidth: 1,
        borderLeftColor: '#E5E5EA',
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    userName: {
        marginLeft: 10,
        fontSize: 14,
        fontWeight: '600',
    },
});
