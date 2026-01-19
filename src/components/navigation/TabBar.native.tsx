import React from 'react';
import { View, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const activeColor = useThemeColor({}, 'tint');
    const inactiveColor = useThemeColor({}, 'icon');
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    if (Platform.OS === 'web') return null;

    return (
        <View style={[
            styles.container,
            {
                backgroundColor,
                borderTopColor: borderColor,
                paddingBottom: Math.max(insets.bottom, 12) + 4,
            }
        ]}>
            {state.routes.map((route, index) => {
                const { options } = descriptors[route.key];
                const isFocused = state.index === index;

                const onPress = () => {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });

                    if (!isFocused && !event.defaultPrevented) {
                        navigation.navigate(route.name);
                    }
                };

                // Special handling for the center "Post" button
                const isPost = route.name === 'post';

                return (
                    <TouchableOpacity
                        key={route.key}
                        onPress={onPress}
                        style={[styles.tabItem, isPost && styles.postTabItem]}
                    >
                        {isPost ? (
                            <View style={styles.postButton}>
                                <IconSymbol name="plus.circle.fill" size={28} color="white" />
                            </View>
                        ) : (
                            <>
                                <IconSymbol
                                    name={options.tabBarIcon ? (options.tabBarIcon as any) : 'house.fill'}
                                    size={24}
                                    color={isFocused ? activeColor : inactiveColor}
                                />
                                <ThemedText style={[
                                    styles.label,
                                    { color: isFocused ? activeColor : inactiveColor }
                                ]}>
                                    {options.title}
                                </ThemedText>
                            </>
                        )}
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
        paddingTop: 12,
        paddingHorizontal: 8,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    postTabItem: {
        marginTop: -20, // Lift the post button
    },
    postButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#101828',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 8,
    },
    label: {
        fontSize: 10,
        marginTop: 4,
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
});
