import { NUTRITION_DEFAULTS } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { WaterTracker } from '@/pages/my-fitness/_widgets/water-tracker';
import { ScreenHeader } from '@/widgets/headers';
import { AddMealModal } from '@/widgets/nutrition/add-meal-modal';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLogNutritionPage } from './useLogNutritionPage';

function MacroItem({ label, value, target, unit, color }: any) {
    const percent = Math.min((parseInt(value) / parseInt(target)) * 100, 100);
    return (
        <View style={styles.macroItemRow}>
            <View style={styles.macroInfo}>
                <ThemedText style={styles.macroLabel}>{label}</ThemedText>
                <ThemedText style={styles.macroValue}>{value}/{target}{unit}</ThemedText>
            </View>
            <View style={styles.progressBarBase}>
                <View style={[styles.progressBarFill, { width: `${percent}%`, backgroundColor: color }]} />
            </View>
        </View>
    );
}

export function LogNutritionPage() {
    const {
        day, historical, loading,
        waterMl,
        adjustWater,
        meals,
        stats,
        macroTargets,
        remainingCals,
        handleDeleteMeal,
        handleDone,
        refreshMeals,
    } = useLogNutritionPage();

    const [addMealModalVisible, setAddMealModalVisible] = useState(false);
    const [selectedMealType, setSelectedMealType] = useState('Breakfast');

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');


    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title={historical ? day : 'Daily Nutrition'}
                leftAction="close"
                rightActions={[{ label: 'Done', onPress: handleDone, kind: 'primary' }]}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Daily Goal Summary */}
                <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
                    <View style={styles.macroRow}>
                        <View style={styles.ringContainer}>
                            <View style={[styles.baseRing, { borderColor: borderColor }]}>
                                <View style={[styles.progressRing, { borderColor: primaryColor, transform: [{ scale: 1.1 }] }]} />
                                <View style={styles.ringCenter}>
                                    <ThemedText style={styles.remainingValue}>{remainingCals}</ThemedText>
                                    <ThemedText style={styles.remainingLabel}>Kcal left</ThemedText>
                                </View>
                            </View>
                        </View>

                        <View style={styles.macrosList}>
                            <MacroItem label="Protein" value={stats.protein.toString()} target={(macroTargets?.protein || 150).toString()} unit="g" color="#F04438" />
                            <MacroItem label="Carbs" value={stats.carbs.toString()} target={(macroTargets?.carbs || 200).toString()} unit="g" color="#12B76A" />
                            <MacroItem label="Fats" value={stats.fats.toString()} target={(macroTargets?.fats || 60).toString()} unit="g" color="#FDB022" />
                        </View>
                    </View>
                </View>

                {/* Water Tracker */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>Water Tracker</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>{waterMl}ml / {NUTRITION_DEFAULTS.waterGoalMl}ml</ThemedText>
                    </View>
                    {!historical && <WaterTracker
                        waterMl={waterMl}
                        onAdjust={adjustWater}
                        goalMl={NUTRITION_DEFAULTS.waterGoalMl}
                    />}
                </View>

                {/* Meals Section */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>{historical ? 'Meals on ' + day : "Today's Meals"}</ThemedText>

                    {!loading && ['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map((mealType) => {
                        const mealItems = meals.filter(m => m.meal_type === mealType);
                        return (
                            <View key={mealType} style={styles.mealGroup}>
                                <View style={styles.mealHeader}>
                                    <ThemedText style={styles.mealTypeName}>{mealType}</ThemedText>
                                    {!historical && <TouchableOpacity
                                        style={styles.addMealBtn}
                                        onPress={() => {
                                            setSelectedMealType(mealType);
                                            setAddMealModalVisible(true);
                                        }}
                                    >
                                        <IconSymbol name="plus.circle.fill" size={24} color={primaryColor} />
                                    </TouchableOpacity>}
                                </View>

                                {mealItems.length > 0 ? (
                                    mealItems.map((item) => (
                                        <View key={item.id} style={[styles.mealItem, { borderBottomColor: borderColor }]}>
                                            <View style={{ flex: 1 }}>
                                                <ThemedText style={styles.mealName}>{item.name}</ThemedText>
                                                <ThemedText style={styles.mealMeta}>{item.protein}g Protein</ThemedText>
                                            </View>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                                <ThemedText style={styles.mealCals}>{item.calories} kcal</ThemedText>
                                                {!historical && <TouchableOpacity
                                                    onPress={() => handleDeleteMeal(item.id)}
                                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                >
                                                    <IconSymbol name="xmark" size={16} color="#F04438" />
                                                </TouchableOpacity>}
                                            </View>
                                        </View>
                                    ))
                                ) : (
                                    <ThemedText style={[styles.emptyMealText, { color: secondaryText }]}>
                                        No entries yet.
                                    </ThemedText>
                                )}
                            </View>
                        );
                    })}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            <AddMealModal
                visible={addMealModalVisible}
                onClose={() => setAddMealModalVisible(false)}
                onSuccess={() => refreshMeals?.()}
                mealType={selectedMealType}
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
    },
    summaryCard: {
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
        marginBottom: 24,
    },
    macroRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ringContainer: {
        width: 120,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
    },
    baseRing: {
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressRing: {
        position: 'absolute',
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 8,
        borderTopColor: 'transparent',
    },
    ringCenter: {
        alignItems: 'center',
    },
    remainingValue: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    remainingLabel: {
        fontSize: 12,
        color: '#667085',
    },
    macrosList: {
        flex: 1,
        marginLeft: 24,
        gap: 12,
    },
    macroItemRow: {
        gap: 4,
    },
    macroInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    macroLabel: {
        fontSize: 13,
        fontWeight: '600',
    },
    macroValue: {
        fontSize: 12,
        color: '#667085',
    },
    progressBarBase: {
        height: 4,
        backgroundColor: '#EAECF0',
        borderRadius: 2,
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    section: {
        marginBottom: 32,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    waterRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    waterGlass: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    mealGroup: {
        marginBottom: 24,
    },
    mealHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    mealTypeName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#667085',
    },
    addMealBtn: {
        padding: 4,
    },
    mealItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    mealName: {
        fontSize: 15,
        fontWeight: '600',
    },
    mealMeta: {
        fontSize: 12,
        color: '#667085',
        marginTop: 2,
    },
    mealCals: {
        fontSize: 15,
        fontWeight: 'bold',
    },
    emptyMealText: {
        fontSize: 14,
        fontStyle: 'italic',
        marginTop: 4,
    }
});
