import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

interface SmartFABProps {
    onAddWater?: () => void;
    onAddSplitDay?: () => void;
    onLogWorkout?: () => void;
    onLogMeal?: () => void;
}

export function SmartFAB({ onAddWater, onAddSplitDay, onLogWorkout, onLogMeal }: SmartFABProps) {
    const [expanded, setExpanded] = useState(false);
    const router = useRouter();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');

    // Animation Values
    const rotation = useSharedValue(0);
    const scale = useSharedValue(1);

    const toggleExpand = () => {
        const next = !expanded;
        setExpanded(next);
        rotation.value = withSpring(next ? 45 : 0);
    };

    const fabStyle = useAnimatedStyle(() => {
        return {
            transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }]
        };
    });

    const actions = [
        { label: 'Log Workout', icon: 'dumbbell.fill', color: '#12B76A', onPress: () => onLogWorkout ? onLogWorkout() : router.push('/log-workout') },
        { label: 'Log Meal', icon: 'fork.knife', color: '#F04438', onPress: () => onLogMeal ? onLogMeal() : router.push('/log-nutrition') },
        { label: 'Water +250ml', icon: 'drop.fill', color: '#2E90FA', onPress: () => onAddWater ? onAddWater() : router.push('/log-nutrition') },
        { label: 'Add Routine', icon: 'calendar', color: '#2E90FA', onPress: () => onAddSplitDay ? onAddSplitDay() : router.push('/(tabs)/my-fitness') },
    ];

    const fabIconColor = isDark ? '#000000' : '#FFFFFF';

    return (
        <>
            {/* Expanded Overlay */}
            <Modal visible={expanded} transparent animationType="fade" onRequestClose={toggleExpand}>
                <Pressable style={styles.overlay} onPress={toggleExpand}>
                    <View style={styles.actionContainer}>
                        {actions.map((action, i) => (
                            <TouchableOpacity
                                key={i}
                                style={styles.actionRow}
                                activeOpacity={0.8}
                                onPress={() => {
                                    toggleExpand();
                                    action.onPress();
                                }}
                            >
                                <View style={[styles.actionLabelCard, { backgroundColor: cardBg }]}>
                                    <ThemedText style={styles.actionLabelText}>{action.label}</ThemedText>
                                </View>
                                <View style={[styles.actionCircle, { backgroundColor: action.color }]}>
                                    <IconSymbol name={action.icon as any} size={20} color="#FFFFFF" />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </Pressable>
            </Modal>

            {/* Main Primary FAB */}
            <TouchableOpacity
                activeOpacity={0.85}
                onPress={toggleExpand}
                style={[
                    styles.fab,
                    {
                        backgroundColor: primaryColor,
                        shadowColor: primaryColor,
                    }
                ]}
            >
                <Animated.View style={fabStyle}>
                    <IconSymbol name="plus" size={28} color={fabIconColor} />
                </Animated.View>
            </TouchableOpacity>
        </>
    );
}

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 8,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        zIndex: 99,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
        alignItems: 'flex-end',
        paddingBottom: 90,
        paddingRight: 20,
    },
    actionContainer: {
        alignItems: 'flex-end',
        gap: 16,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    actionLabelCard: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    actionLabelText: {
        fontSize: 13,
        fontWeight: 'bold',
    },
    actionCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    }
});
