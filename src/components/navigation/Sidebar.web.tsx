import { useThemeColor } from '@/hooks/use-theme-color';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useNavigation } from './navigation-context';

export function Sidebar() {
    const router = useRouter();
    const pathname = usePathname();
    const { width } = useWindowDimensions();
    const { isSidebarVisible, toggleSidebar, setChatOpen } = useNavigation();

    const isLargeScreen = width >= 1024;
    const shouldShow = isLargeScreen || isSidebarVisible;

    const activeColor = useThemeColor({}, 'tint');
    const inactiveColor = useThemeColor({}, 'icon');
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const placeholderColor = useThemeColor({}, 'icon');

    if (Platform.OS !== 'web' || !shouldShow) return null;

    const navItems = [
        { name: 'Home', href: '/', icon: 'house.fill' },
        { name: 'Discover', href: '/discover', icon: 'compass.fill' },
        { name: 'MyFitness', href: '/my-fitness', icon: 'dumbbell.fill' },
        { name: 'Messages', href: '/messages', icon: 'paperplane.fill', isChat: true },
        { name: 'Post', href: '/post', icon: 'plus.circle.fill' },
        { name: 'Profile', href: '/profile', icon: 'person.fill' },
    ];

    return (
        <View style={[
            styles.container,
            { backgroundColor, borderRightColor: borderColor },
            isLargeScreen ? styles.fixedSidebar : styles.overlaySidebar
        ]}>
            {/* On Small Screens, show Logo + Close button */}
            {!isLargeScreen && (
                <>
                    <View style={styles.centerSection}>
                        <View style={[styles.searchContainer, { backgroundColor: '#F2F4F7' }]}>
                            <IconSymbol name="magnifyingglass" size={20} color={placeholderColor} />
                            <TextInput
                                placeholder="Search trainers, gyms, or workouts..."
                                placeholderTextColor={placeholderColor}
                                style={styles.searchInput}
                            />
                        </View>
                    </View>
                </>
            )}

            <View style={[styles.navItems, isLargeScreen && styles.navItemsDesktop]}>
                {navItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Pressable
                            key={item.href}
                            onPress={() => {
                                if (item.isChat && isLargeScreen) {
                                    setChatOpen(true);
                                } else {
                                    router.push(item.href as any);
                                }
                                if (!isLargeScreen) toggleSidebar();
                            }}
                            style={({ hovered, pressed }) => [
                                styles.navItem,
                                isActive && styles.activeNavItem,
                                (hovered || pressed) && styles.hoveredNavItem,
                            ]}
                        >
                            <IconSymbol
                                name={item.icon as any}
                                size={24}
                                color={isActive ? activeColor : inactiveColor}
                            />
                            <ThemedText
                                style={[
                                    styles.navLabel,
                                    { color: isActive ? activeColor : inactiveColor },
                                    isActive && styles.activeLabel
                                ]}
                            >
                                {item.name}
                            </ThemedText>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: 240,
        height: '100%',
        padding: 16,
        borderRightWidth: 1,
    },
    fixedSidebar: {
        position: 'relative',
    },
    overlaySidebar: {
        position: 'absolute',
        left: 0,
        top: 0,
        zIndex: 100,
        backgroundColor: '#fff',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 24,
        paddingHorizontal: 8,
        marginBottom: 16,
    },
    logoText: {
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: 1,
    },
    navItems: {
        flex: 1,
    },
    navItemsDesktop: {
        paddingTop: 24, // Add space since logo is gone
    },
    navItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 8,
        marginBottom: 4,
    },
    activeNavItem: {
        backgroundColor: '#F2F4F7',
    },
    hoveredNavItem: {
        backgroundColor: '#F9FAFB',
    },
    navLabel: {
        marginLeft: 12,
        fontSize: 16,
        fontWeight: '500',
    },
    activeLabel: {
        fontWeight: '700',
    },
    centerSection: {
        marginBottom: 20,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 2,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#101828',
        padding: 0,
    },
});
