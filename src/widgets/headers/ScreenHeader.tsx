import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ScreenHeaderAction {
    icon?: string;
    label?: string;
    onPress: () => void;
    kind?: 'primary' | 'secondary';
    accessibilityLabel?: string;
}

interface ScreenHeaderProps {
    title: string;
    leftAction?: 'back' | 'close' | ScreenHeaderAction;
    rightActions?: ScreenHeaderAction[];
    ignoreSafeArea?: boolean;
}

export function ScreenHeader({
    title,
    leftAction = 'back',
    rightActions = [],
    ignoreSafeArea = false,
}: ScreenHeaderProps) {

    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const iconColor = useThemeColor({}, 'icon');
    const border = useThemeColor({}, 'border');
    const backgroundColor = useThemeColor({}, 'background');
    const accentColor = useThemeColor({}, 'accent');
    const insets = useSafeAreaInsets();

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
    };

    const handleBack = () => {
        triggerHaptic();
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const renderLeft = () => {
        if (leftAction === 'back') {
            return (
                <Pressable
                    style={styles.leftBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={handleBack}
                    accessibilityLabel="Go back"
                    accessibilityRole="button"
                >
                    <IconSymbol name="chevron.left" size={24} color={iconColor} />
                </Pressable>
            );
        }
        if (leftAction === 'close') {
            return (
                <Pressable
                    style={styles.leftBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={handleBack}
                    accessibilityLabel="Close"
                    accessibilityRole="button"
                >
                    <IconSymbol name="xmark" size={20} color={iconColor} />
                </Pressable>
            );
        }
        if (typeof leftAction === 'object') {
            return (
                <Pressable
                    style={styles.leftBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    onPress={() => {
                        triggerHaptic();
                        leftAction.onPress();
                    }}
                    accessibilityLabel={leftAction.accessibilityLabel || leftAction.label || 'Action'}
                    accessibilityRole="button"
                >
                    {leftAction.icon ? (
                        <IconSymbol name={leftAction.icon as any} size={24} color={iconColor} />
                    ) : (
                        <ThemedText style={styles.actionLabel}>{leftAction.label}</ThemedText>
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
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                onPress={() => {
                                    triggerHaptic();
                                    action.onPress();
                                }}
                                accessibilityLabel={action.accessibilityLabel || action.label || 'Primary action'}
                                accessibilityRole="button"
                            >
                                <ThemedText style={styles.primaryBtnText}>{action.label}</ThemedText>
                            </Pressable>
                        );
                    }
                    return (
                        <Pressable
                            key={index}
                            style={styles.iconBtn}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            onPress={() => {
                                triggerHaptic();
                                action.onPress();
                            }}
                            accessibilityLabel={action.accessibilityLabel || action.label || 'Action'}
                            accessibilityRole="button"
                        >
                            {action.icon ? (
                                <IconSymbol name={action.icon as any} size={22} color={iconColor} />
                            ) : (
                                <ThemedText style={[styles.actionLabel, { color: primaryColor }]}>{action.label}</ThemedText>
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
            {!ignoreSafeArea && <View style={{ height: insets.top }} />}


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
        paddingHorizontal: 12,
    },
    sideSection: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 44,
    },
    leftBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    rightContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
    },
    iconBtn: {
        marginLeft: 8,
        minWidth: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionLabel: {
        fontSize: 15,
        fontWeight: '600',
    },
    primaryBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginLeft: 8,
        minHeight: 36,
        justifyContent: 'center',
        alignItems: 'center',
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
        marginHorizontal: 8,
    },
    spacer: {
        width: 44,
        height: 44,
    },
});
