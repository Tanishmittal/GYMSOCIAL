import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const activeColor = useThemeColor({}, 'tabIconSelected');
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

    return (
        <View style={[
            styles.container,
            {
                backgroundColor,
                borderTopColor: borderColor,
                paddingBottom: Math.max(insets.bottom, 12) + 4,
            }
        ]}>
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

                return (
                    <TouchableOpacity
                        key={route.key}
                        onPress={onPress}
                        style={styles.tabItem}
                        accessibilityRole="button"
                        accessibilityState={isFocused ? { selected: true } : {}}
                        accessibilityLabel={options.title || route.name}
                    >
                        <IconSymbol
                            name={typeof options.tabBarIcon === 'string' ? (options.tabBarIcon as any) : 'house.fill'}
                            size={24}
                            color={isFocused ? activeColor : inactiveColor}
                        />
                        <ThemedText style={[
                            styles.label,
                            { color: isFocused ? activeColor : inactiveColor }
                        ]}>
                            {options.title}
                        </ThemedText>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        borderTopWidth: 1,
        paddingTop: 10,
        paddingHorizontal: 8,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
    },
    label: {
        fontSize: 10,
        marginTop: 4,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
});
