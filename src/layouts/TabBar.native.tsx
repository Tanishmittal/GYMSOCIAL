import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const isDark = useColorScheme() === 'dark';
    const inactiveColor = useThemeColor({}, 'tabIconDefault');
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    if (Platform.OS === 'web') return null;

    // Filter out hidden routes (e.g. href: null or post)
    const visibleRoutes = state.routes.filter((route) => {
        const { options } = descriptors[route.key];
        const href = (options as Record<string, any>)?.href;
        return href !== null && route.name !== 'post';
    });

    const activePillBg = isDark ? '#FFFFFF' : '#000000';
    const activePillText = isDark ? '#000000' : '#FFFFFF';

    return (
        <View
            style={[
                styles.dockWrapper,
                {
                    backgroundColor,
                    borderTopColor: borderColor,
                    paddingBottom: Math.max(insets.bottom, 10),
                },
            ]}
        >
            <View style={styles.dockContainer}>
                {visibleRoutes.map((route) => {
                    const { options } = descriptors[route.key];
                    const isFocused = state.routes[state.index]?.key === route.key;

                    const onPress = () => {
                        if (Platform.OS !== 'web') {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        }
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });

                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name);
                        }
                    };

                    const iconName = typeof options.tabBarIcon === 'string'
                        ? (options.tabBarIcon as any)
                        : 'house.fill';

                    if (isFocused) {
                        return (
                            <TouchableOpacity
                                key={route.key}
                                onPress={onPress}
                                style={[styles.activePill, { backgroundColor: activePillBg }]}
                                activeOpacity={0.85}
                                accessibilityRole="button"
                                accessibilityState={{ selected: true }}
                                accessibilityLabel={options.title || route.name}
                            >
                                <IconSymbol
                                    name={iconName}
                                    size={18}
                                    color={activePillText}
                                />
                                <ThemedText style={[styles.activePillLabel, { color: activePillText }]}>
                                    {options.title || route.name}
                                </ThemedText>
                            </TouchableOpacity>
                        );
                    }

                    return (
                        <TouchableOpacity
                            key={route.key}
                            onPress={onPress}
                            style={styles.inactiveTab}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityState={{ selected: false }}
                            accessibilityLabel={options.title || route.name}
                        >
                            <IconSymbol
                                name={iconName}
                                size={22}
                                color={inactiveColor}
                            />
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    dockWrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dockContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        width: '100%',
        maxWidth: 500,
        paddingHorizontal: 8,
    },
    activePill: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 24,
    },
    activePillLabel: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    inactiveTab: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 22,
    },
});
