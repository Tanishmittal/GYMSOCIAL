import React, { useState } from 'react';
import { StyleSheet, View, Pressable, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EXERCISE_SPLIT = [
    { day: 'Mon', label: 'Push', muscles: 'Chest, Shoulders, Triceps', icon: 'dumbbell.fill' },
    { day: 'Tue', label: 'Pull', muscles: 'Back, Biceps', icon: 'dumbbell.fill' },
    { day: 'Wed', label: 'Legs', muscles: 'Quads, Hamstrings, Glutes', icon: 'dumbbell.fill' },
    { day: 'Thu', label: 'Push', muscles: 'Chest, Shoulders, Triceps', icon: 'dumbbell.fill' },
    { day: 'Fri', label: 'Pull', muscles: 'Back, Biceps', icon: 'dumbbell.fill' },
    { day: 'Sat', label: 'Legs', muscles: 'Quads, Hamstrings, Glutes', icon: 'dumbbell.fill' },
    { day: 'Sun', label: 'Rest', muscles: 'Active Recovery', icon: 'heart.fill' },
];

const FOOD_PLAN = [
    { day: 'Mon', label: 'High Carb', calories: '2800', protein: '180g', icon: 'bolt.fill' },
    { day: 'Tue', label: 'Moderate', calories: '2500', protein: '200g', icon: 'star.fill' },
    { day: 'Wed', label: 'High Carb', calories: '2800', protein: '180g', icon: 'bolt.fill' },
    { day: 'Thu', label: 'Moderate', calories: '2500', protein: '200g', icon: 'star.fill' },
    { day: 'Fri', label: 'Moderate', calories: '2500', protein: '200g', icon: 'star.fill' },
    { day: 'Sat', label: 'High Carb', calories: '2800', protein: '180g', icon: 'bolt.fill' },
    { day: 'Sun', label: 'Low Carb', calories: '2200', protein: '220g', icon: 'heart.fill' },
];

export function WeeklySplit() {
    const [activeTab, setActiveTab] = useState<'exercise' | 'food'>('exercise');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const data = activeTab === 'exercise' ? EXERCISE_SPLIT : FOOD_PLAN;

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>WEEKLY SPLIT</ThemedText>
            </View>

            {/* Tab Switcher */}
            <View style={[styles.tabContainer, { backgroundColor: badgeBg }]}>
                <Pressable
                    style={[styles.tab, activeTab === 'exercise' && { backgroundColor: cardBg }]}
                    onPress={() => setActiveTab('exercise')}
                >
                    <IconSymbol name="dumbbell.fill" size={16} color={activeTab === 'exercise' ? accentColor : secondaryColor} />
                    <ThemedText style={[styles.tabText, { color: activeTab === 'exercise' ? textColor : secondaryColor }]}>
                        Exercise
                    </ThemedText>
                </Pressable>
                <Pressable
                    style={[styles.tab, activeTab === 'food' && { backgroundColor: cardBg }]}
                    onPress={() => setActiveTab('food')}
                >
                    <IconSymbol name="heart.fill" size={16} color={activeTab === 'food' ? accentColor : secondaryColor} />
                    <ThemedText style={[styles.tabText, { color: activeTab === 'food' ? textColor : secondaryColor }]}>
                        Nutrition
                    </ThemedText>
                </Pressable>
            </View>

            {/* Content */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {data.map((item, index) => (
                    <View key={index} style={[styles.dayCard, { borderColor: border }]}>
                        <ThemedText style={[styles.dayLabel, { color: secondaryColor }]}>{item.day}</ThemedText>
                        <View style={[styles.iconCircle, { backgroundColor: accentColor + '20' }]}>
                            <IconSymbol name={item.icon as any} size={18} color={accentColor} />
                        </View>
                        <ThemedText style={[styles.splitLabel, { color: textColor }]}>{item.label}</ThemedText>
                        {activeTab === 'exercise' ? (
                            <ThemedText style={[styles.detailText, { color: secondaryColor }]} numberOfLines={2}>
                                {(item as typeof EXERCISE_SPLIT[0]).muscles}
                            </ThemedText>
                        ) : (
                            <View>
                                <ThemedText style={[styles.detailText, { color: secondaryColor }]}>
                                    {(item as typeof FOOD_PLAN[0]).calories} cal
                                </ThemedText>
                                <ThemedText style={[styles.detailText, { color: secondaryColor }]}>
                                    {(item as typeof FOOD_PLAN[0]).protein} protein
                                </ThemedText>
                            </View>
                        )}
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    header: {
        marginBottom: 12,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    tabContainer: {
        flexDirection: 'row',
        padding: 4,
        borderRadius: 12,
        marginBottom: 16,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
        gap: 6,
    },
    tabText: {
        fontSize: 13,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 10,
    },
    dayCard: {
        width: 100,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
    },
    dayLabel: {
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 8,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    splitLabel: {
        fontSize: 13,
        fontWeight: '800',
        marginBottom: 4,
    },
    detailText: {
        fontSize: 10,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 14,
    },
});
