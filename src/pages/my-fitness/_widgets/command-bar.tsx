import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface CommandBarProps {
    onAddWater: () => void;
    onLogWeight: () => void;
    onNewMeal: () => void;
    onStartWorkout: () => void;
}

export function CommandBar({ onAddWater, onLogWeight, onNewMeal, onStartWorkout }: CommandBarProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    const actions = [
        { label: 'Add Water', icon: 'drop.fill', onPress: onAddWater, color: '#3FB9FC' },
        { label: 'Log Weight', icon: 'scalemass.fill', onPress: onLogWeight, color: '#FDB022' },
        { label: 'New Meal', icon: 'fork.knife', onPress: onNewMeal, color: '#F04438' },
        { label: 'Start Workout', icon: 'play.fill', onPress: onStartWorkout, color: '#12B76A' },
    ];

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            style={styles.container}
        >
            {actions.map((action) => (
                <Pressable
                    key={action.label}
                    style={({ pressed }) => [
                        styles.actionBtn,
                        { backgroundColor: cardColor, borderColor, opacity: pressed ? 0.7 : 1 }
                    ]}
                    onPress={action.onPress}
                >
                    <View style={[styles.iconCircle, { backgroundColor: `${action.color}15` }]}>
                        <IconSymbol name={action.icon as any} size={20} color={action.color} />
                    </View>
                    <ThemedText style={styles.actionLabel}>{action.label}</ThemedText>
                </Pressable>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: 24,
    },
    scrollContent: {
        paddingRight: 20,
        gap: 12,
    },
    actionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 16,
        borderWidth: 1,
        gap: 10,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionLabel: {
        fontSize: 13,
        fontWeight: '700',
    },
});
