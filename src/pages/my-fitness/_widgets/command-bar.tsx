import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

interface CommandBarProps {
    onAddWater: () => void;
    onNewMeal: () => void;
    onStartWorkout: () => void;
    onCreateRoutine: () => void;
    onExerciseLibrary: () => void;
    onCreateGoal: () => void;
    onHistory?: () => void;
}

export function CommandBar({
    onAddWater,
    onNewMeal,
    onStartWorkout,
    onCreateRoutine,
    onExerciseLibrary,
    onCreateGoal,
    onHistory,
}: CommandBarProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    const row1Actions = [
        { label: 'Log Meal', icon: 'fork.knife', onPress: onNewMeal, color: '#F04438' },
        { label: 'Log Workout', icon: 'play.fill', onPress: onStartWorkout, color: '#12B76A' },
        { label: 'History', icon: 'clock.fill', onPress: onHistory || (() => {}), color: '#8B5CF6' },
    ];

    const row2Actions = [
        { label: 'New Routine', icon: 'plus.circle.fill', onPress: onCreateRoutine, color: '#0284C7' },
        { label: 'Exercise Library', icon: 'book.fill', onPress: onExerciseLibrary, color: '#16A34A' },
        { label: 'Set Goal', icon: 'flag.fill', onPress: onCreateGoal, color: '#F59E0B' },
    ];

    return (
        <View style={styles.container}>
            {/* Row 1: 3 Ultra-Compact Inline Quick Loggers */}
            <View style={styles.row}>
                {row1Actions.map((action) => (
                    <Pressable
                        key={action.label}
                        style={({ pressed }) => [
                            styles.actionBtn,
                            { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.7 : 1 }
                        ]}
                        onPress={action.onPress}
                    >
                        <IconSymbol name={action.icon as any} size={13} color={action.color} />
                        <ThemedText
                            style={styles.actionLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {action.label}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>

            {/* Row 2: 3 Ultra-Compact Inline Builders & Library Actions */}
            <View style={styles.row}>
                {row2Actions.map((action) => (
                    <Pressable
                        key={action.label}
                        style={({ pressed }) => [
                            styles.actionBtn,
                            { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.7 : 1 }
                        ]}
                        onPress={action.onPress}
                    >
                        <IconSymbol name={action.icon as any} size={13} color={action.color} />
                        <ThemedText
                            style={styles.actionLabel}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            {action.label}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 6,
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        gap: 6,
    },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 6,
        gap: 5,
        height: 36,
    },
    actionLabel: {
        fontSize: 11,
        fontWeight: '700',
    },
});
