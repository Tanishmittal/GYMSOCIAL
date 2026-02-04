import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { DashboardMode } from './mode-switcher';

interface SmartFABProps {
    mode: DashboardMode;
}

export function SmartFAB({ mode }: SmartFABProps) {
    const [expanded, setExpanded] = useState(false);
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');

    // Animation Values
    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);

    const handlePress = () => {
        setExpanded(!expanded);
        rotation.value = withSpring(expanded ? 0 : 45);
    };

    const fabStyle = useAnimatedStyle(() => {
        return {
            transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }]
        };
    });

    const actions = mode === 'TRAINING' ? [
        { label: 'Log Workout', icon: 'dumbbell.fill', color: '#12B76A', onPress: () => router.push('/workout/player?id=new&title=Custom Session') },
        { label: 'Add Split Day', icon: 'calendar', color: '#2E90FA', onPress: () => { } },
        { label: 'Update PRs', icon: 'trophy.fill', color: '#FDB022', onPress: () => { } }
    ] : [
        { label: 'Log Meal', icon: 'carrot.fill', color: '#F04438', onPress: () => router.push('/log-nutrition') },
        { label: 'Scan Barcode', icon: 'barcode.viewfinder', color: '#667085', onPress: () => { } },
        { label: 'Water +250ml', icon: 'drop.fill', color: '#2E90FA', onPress: () => { } }
    ];

    return (
        <>
            {/* Expanded Overlay */}
            <Modal visible={expanded} transparent animationType="fade">
                <Pressable style={styles.overlay} onPress={handlePress}>
                    <View style={styles.actionContainer}>
                        {actions.map((action, i) => (
                            <TouchableOpacity
                                key={i}
                                style={styles.actionRow}
                                onPress={() => {
                                    handlePress();
                                    action.onPress();
                                }}
                            >
                                <View style={[styles.labelTag, { backgroundColor: '#FFF' }]}>
                                    <ThemedText style={styles.labelText}>{action.label}</ThemedText>
                                </View>
                                <View style={[styles.actionBtn, { backgroundColor: action.color }]}>
                                    <IconSymbol name={action.icon as any} size={20} color="#FFF" />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Pressable>
            </Modal>

            {/* Smart FAB */}
            <Pressable
                onPress={handlePress}
                onPressIn={() => scale.value = withTiming(0.9)}
                onPressOut={() => scale.value = withTiming(1)}
                style={styles.fabWrapper}
            >
                <Animated.View style={[styles.fabContainer, fabStyle]}>
                    <LinearGradient
                        colors={[primaryColor, '#7F56D9']}
                        style={styles.gradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <IconSymbol name="plus" size={28} color="#FFF" />
                    </LinearGradient>
                </Animated.View>
            </Pressable>
        </>
    );
}

const styles = StyleSheet.create({
    fabWrapper: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        shadowColor: process.env.EXPO_OS === 'ios' ? '#000' : undefined,
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4.65,
        elevation: 8,
    },
    fabContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
    },
    gradient: {
        width: '100%',
        height: '100%',
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)', // Glassmorphic dim
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
        paddingBottom: 100, // Space for FAB
        paddingRight: 24,
    },
    actionContainer: {
        gap: 16,
        alignItems: 'flex-end',
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    labelTag: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    labelText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#101828',
    },
    actionBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 4,
    },
});
