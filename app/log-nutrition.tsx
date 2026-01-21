import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { NUTRITION_DEFAULTS } from '@/constants/config';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { MealLog, NutritionService } from '@/services/nutrition.service';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Meal {
    id: string;
    name: string;
    calories: number;
    protein: number;
    type: string;
}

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

export default function LogNutritionScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    const [waterGlasses, setWaterGlasses] = useState(4);
    const [meals, setMeals] = useState<MealLog[]>([]);
    const [loading, setLoading] = useState(true);

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (!user) return;

        const loadNutrition = async () => {
            setLoading(true);
            const { data } = await NutritionService.getDailyLogs(user.id, today);
            if (data) setMeals(data);
            setLoading(false);
        };

        loadNutrition();
    }, [user, today]);

    const stats = useMemo(() => {
        return meals.reduce((acc, log) => ({
            calories: acc.calories + log.calories,
            protein: acc.protein + log.protein,
            carbs: acc.carbs + log.carbs,
            fats: acc.fats + log.fats
        }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
    }, [meals]);

    const totalCals = stats.calories;

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');

    const targetCals = NUTRITION_DEFAULTS.targetCalories;
    const progressPercent = Math.min((totalCals / targetCals) * 100, 100);

    return (
        <ThemedView style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={secondaryText} />
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>Daily Nutrition</ThemedText>
                <TouchableOpacity style={styles.saveButton} onPress={() => router.back()}>
                    <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Done</ThemedText>
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Daily Goal Summary */}
                <View style={[styles.summaryCard, { backgroundColor: cardColor, borderColor }]}>
                    <View style={styles.macroRow}>
                        <View style={styles.ringContainer}>
                            {/* Simple Circle Placeholder for Progres Ring */}
                            <View style={[styles.baseRing, { borderColor: borderColor }]}>
                                <View style={[styles.progressRing, { borderColor: primaryColor, transform: [{ scale: 1.1 }] }]} />
                                <View style={styles.ringCenter}>
                                    <ThemedText style={styles.remainingValue}>{targetCals - totalCals}</ThemedText>
                                    <ThemedText style={styles.remainingLabel}>Kcal left</ThemedText>
                                </View>
                            </View>
                        </View>

                        <View style={styles.macrosList}>
                            <MacroItem label="Protein" value={stats.protein.toString()} target={NUTRITION_DEFAULTS.targetProtein.toString()} unit="g" color="#F04438" />
                            <MacroItem label="Carbs" value={stats.carbs.toString()} target={NUTRITION_DEFAULTS.targetCarbs.toString()} unit="g" color="#12B76A" />
                            <MacroItem label="Fats" value={stats.fats.toString()} target={NUTRITION_DEFAULTS.targetFats.toString()} unit="g" color="#FDB022" />
                        </View>
                    </View>
                </View>

                {/* Water Tracker */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>Water Tracker</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>{waterGlasses * 250}ml / {NUTRITION_DEFAULTS.waterGoalMl}ml</ThemedText>
                    </View>
                    <View style={styles.waterRow}>
                        {Array.from({ length: 12 }).map((_, i) => (
                            <TouchableOpacity
                                key={i}
                                onPress={() => setWaterGlasses(i + 1)}
                                style={[
                                    styles.waterGlass,
                                    {
                                        backgroundColor: i < waterGlasses ? '#0086FF' : cardColor,
                                        borderColor: i < waterGlasses ? '#0086FF' : borderColor
                                    }
                                ]}
                            >
                                <Ionicons name="water" size={16} color={i < waterGlasses ? '#FFF' : '#98A2B3'} />
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Meals Section */}
                <View style={styles.section}>
                    <ThemedText style={styles.sectionTitle}>Today&apos;s Meals</ThemedText>

                    {['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map((mealType) => {
                        const mealItems = meals.filter(m => m.meal_type === mealType);
                        return (
                            <View key={mealType} style={styles.mealGroup}>
                                <View style={styles.mealHeader}>
                                    <ThemedText style={styles.mealTypeName}>{mealType}</ThemedText>
                                    <TouchableOpacity style={styles.addMealBtn}>
                                        <Ionicons name="add-circle" size={24} color={primaryColor} />
                                    </TouchableOpacity>
                                </View>

                                {mealItems.length > 0 ? (
                                    mealItems.map((item) => (
                                        <View key={item.id} style={[styles.mealItem, { borderBottomColor: borderColor }]}>
                                            <View>
                                                <ThemedText style={styles.mealName}>{item.name}</ThemedText>
                                                <ThemedText style={styles.mealMeta}>{item.protein}g Protein</ThemedText>
                                            </View>
                                            <ThemedText style={styles.mealCals}>{item.calories} kcal</ThemedText>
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
        </ThemedView>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    closeButton: {
        width: 40,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    saveButton: {
        width: 40,
        alignItems: 'flex-end',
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
