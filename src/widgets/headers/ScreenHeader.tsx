import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ScreenHeaderAction {
    icon?: string;
    label?: string;
    onPress: () => void;
    kind?: 'primary' | 'secondary';
}

interface ScreenHeaderProps {
    title: string;
    leftAction?: 'back' | 'close' | ScreenHeaderAction;
    rightActions?: ScreenHeaderAction[];
}

export function ScreenHeader({ title, leftAction = 'back', rightActions = [] }: ScreenHeaderProps) {
    const router = useRouter();
    const textColor = useThemeColor({}, 'text');
    const iconColor = useThemeColor({}, 'icon');
    const border = useThemeColor({}, 'border');
    const backgroundColor = useThemeColor({}, 'background');
    const accentColor = useThemeColor({}, 'accent');
    const insets = useSafeAreaInsets();

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const renderLeft = () => {
        if (leftAction === 'back') {
            return (
                <Pressable style={styles.leftBtn} onPress={handleBack}>
                    <IconSymbol name="chevron.left" size={24} color={iconColor} />
                </Pressable>
            );
        }
        if (leftAction === 'close') {
            return (
                <Pressable style={styles.leftBtn} onPress={handleBack}>
                    <IconSymbol name="xmark" size={20} color={iconColor} />
                </Pressable>
            );
        }
        if (typeof leftAction === 'object') {
            return (
                <Pressable style={styles.leftBtn} onPress={leftAction.onPress}>
                    {leftAction.icon ? (
                        <IconSymbol name={leftAction.icon as any} size={24} color={iconColor} />
                    ) : (
                        <ThemedText>{leftAction.label}</ThemedText>
                    )}
                </Pressable>
            );
        }
        return <View style={styles.spacer} />;
    };

    const renderRight = () => {
        return (
            <View style={styles.rightContainer}>
                {rightActions.map((action, index) => {
                    if (action.kind === 'primary') {
                        return (
                            <Pressable
                                key={index}
                                style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                                onPress={action.onPress}
                            >
                                <ThemedText style={styles.primaryBtnText}>{action.label}</ThemedText>
                            </Pressable>
                        );
                    }
                    return (
                        <Pressable key={index} style={styles.iconBtn} onPress={action.onPress}>
                            {action.icon ? (
                                <IconSymbol name={action.icon as any} size={22} color={iconColor} />
                            ) : (
                                <ThemedText>{action.label}</ThemedText>
                            )}
                        </Pressable>
                    );
                })}
            </View>
        );
    };

    return (
        <View style={{ borderBottomColor: border, borderBottomWidth: 1, backgroundColor }}>
            {/* Safe Area Spacer */}
            <View style={{ height: insets.top }} />

            {/* Header Content */}
            <View style={styles.header}>
                <View style={styles.sideSection}>{renderLeft()}</View>
                <ThemedText style={styles.title} numberOfLines={1}>{title}</ThemedText>
                <View style={styles.sideSection}>{renderRight()}</View>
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
    sideSection: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 40,
    },
    leftBtn: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    rightContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    iconBtn: {
        marginLeft: 16,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    primaryBtn: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        marginLeft: 8,
    },
    primaryBtnText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '700',
    },
    title: {
        fontSize: 17,
        fontWeight: '700',
        textAlign: 'center',
        flex: 1,
    },
    spacer: {
        width: 40,
    },
});
