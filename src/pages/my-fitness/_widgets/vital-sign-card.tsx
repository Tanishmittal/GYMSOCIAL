import { NUTRITION_DEFAULTS } from '@/constants/config';
import { parseFitnessBasics } from '../fitness-basics';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import React, { useState } from 'react';
import {
    ActivityIndicator, Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface VitalSignCardProps {
    profile: any;
    nutritionReady?: boolean;
    briefing?: string;
    nutritionStats?: {
        calories: number;
        protein: number;
        carbs: number;
        fats: number;
        water: number;
    };
    calorieTarget?: number;
    macroTargets?: {
        protein: number;
        carbs: number;
        fats: number;
    };
    onAddWater?: (amount?: number) => void;
    onMinusWater?: () => void;
    onUpdate?: () => void;
}

export function VitalSignCard({
    profile,
    nutritionReady = true,
    briefing,
    nutritionStats,
    calorieTarget = 2400,
    macroTargets = { protein: 160, carbs: 220, fats: 65 },
    onAddWater,
    onMinusWater,
    onUpdate
}: VitalSignCardProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [weightOnly, setWeightOnly] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [saving, setSaving] = useState(false);

    // Custom nutrition targets modal state
    const [targetsModalVisible, setTargetsModalVisible] = useState(false);
    const [savingTargets, setSavingTargets] = useState(false);
    const [targetCalories, setTargetCalories] = useState('');
    const [targetProtein, setTargetProtein] = useState('');
    const [targetCarbs, setTargetCarbs] = useState('');
    const [targetFats, setTargetFats] = useState('');
    const [targetMode, setTargetMode] = useState<'ratio' | 'free'>('ratio');
    const [macroRatio, setMacroRatio] = useState({ protein: 0.3, carbs: 0.4, fats: 0.3 });

    // Form states
    const [weight, setWeight] = useState('');
    const [height, setHeight] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState<'male' | 'female'>('male');
    const [activityLevel, setActivityLevel] = useState<string>('moderate');
    const [fitnessGoal, setFitnessGoal] = useState<string>('maintenance');

    if (!profile) return null;

    const currentHeightM = (profile.height || 0) / 100;
    const currentWeightKg = profile.weight || 0;
    const currentBmi = currentHeightM > 0 && currentWeightKg > 0
        ? (currentWeightKg / (currentHeightM * currentHeightM)).toFixed(1)
        : '--';

    const goalLabel = profile.fitnessGoal
        ? profile.fitnessGoal.replace(/_/g, ' ').toUpperCase()
        : 'MAINTENANCE';

    // 4 Vitals: Weight, Height, Age (with small edit buttons) & BMI
    const vitals = [
        { label: 'WEIGHT', value: profile.weight || '--', unit: 'kg', icon: 'scalemass.fill', editable: true },
        { label: 'HEIGHT', value: profile.height || '--', unit: 'cm', icon: 'ruler.fill', editable: true },
        { label: 'AGE', value: profile.age || '--', unit: 'yrs', icon: 'person.fill', editable: true },
        { label: 'BMI', value: currentBmi, unit: '', icon: 'heart.fill', editable: false },
    ];

    // Live preview BMI inside edit modal
    const inputHeightM = parseFloat(height) / 100;
    const inputWeightKg = parseFloat(weight);
    const previewBmi = inputHeightM > 0 && inputWeightKg > 0
        ? (inputWeightKg / (inputHeightM * inputHeightM)).toFixed(1)
        : '--';

    // Nutrition & Hydration calculations
    const caloriesConsumed = Number.isFinite(nutritionStats?.calories) ? nutritionStats!.calories : 0;
    const calTarget = Number.isFinite(calorieTarget) && calorieTarget > 0 ? calorieTarget : 2400;
    const calPercent = Math.min(100, Math.round((caloriesConsumed / calTarget) * 100));
    const proteinTarget = Number.isFinite(macroTargets?.protein) && macroTargets.protein > 0 ? macroTargets.protein : 160;
    const carbsTarget = Number.isFinite(macroTargets?.carbs) && macroTargets.carbs >= 0 ? macroTargets.carbs : 220;
    const fatsTarget = Number.isFinite(macroTargets?.fats) && macroTargets.fats > 0 ? macroTargets.fats : 65;

    const waterLiters = nutritionStats?.water || 0;
    const waterMl = Math.round(waterLiters * 1000);
    const waterGoalMl = NUTRITION_DEFAULTS.waterGoalMl;
    const waterPercent = Math.min(100, Math.round((waterMl / waterGoalMl) * 100));

    const hasCustomTargets =
        profile.customCalorieTarget != null ||
        profile.customProteinTarget != null ||
        profile.customCarbsTarget != null ||
        profile.customFatsTarget != null;

    const estimatedTargetFromMacros = Math.round(proteinTarget * 4 + carbsTarget * 4 + fatsTarget * 9);

    const previewProtein = Number(targetProtein);
    const previewCarbs = Number(targetCarbs);
    const previewFats = Number(targetFats);
    const previewEstimatedCalories =
        Number.isFinite(previewProtein) && previewProtein >= 0 &&
        Number.isFinite(previewCarbs) && previewCarbs >= 0 &&
        Number.isFinite(previewFats) && previewFats >= 0
            ? Math.round(previewProtein * 4 + previewCarbs * 4 + previewFats * 9)
            : 0;

    const computeRatio = (pro: number, carb: number, fat: number) => {
        const pCal = Math.max(0, pro) * 4;
        const cCal = Math.max(0, carb) * 4;
        const fCal = Math.max(0, fat) * 9;
        const total = pCal + cCal + fCal;
        if (!Number.isFinite(total) || total <= 0) {
            return { protein: 0.3, carbs: 0.4, fats: 0.3 };
        }
        return {
            protein: pCal / total,
            carbs: cCal / total,
            fats: fCal / total,
        };
    };

    const applyRatioForCalories = (cals: number, ratio = macroRatio) => {
        if (!Number.isFinite(cals) || cals <= 0) return;
        setTargetProtein(String(Math.round((cals * ratio.protein) / 4)));
        setTargetCarbs(String(Math.round((cals * ratio.carbs) / 4)));
        setTargetFats(String(Math.round((cals * ratio.fats) / 9)));
    };

    const handleCalorieTargetChange = (value: string) => {
        setTargetCalories(value);
        if (targetMode === 'ratio') {
            const cals = Number(value);
            if (Number.isFinite(cals) && cals > 0) {
                applyRatioForCalories(cals);
            }
        }
    };

    const switchTargetMode = (mode: 'ratio' | 'free') => {
        if (mode === targetMode) return;
        if (mode === 'ratio') {
            const nextRatio = computeRatio(
                Number(targetProtein) || 0,
                Number(targetCarbs) || 0,
                Number(targetFats) || 0,
            );
            setMacroRatio(nextRatio);
            const cals = Number(targetCalories);
            if (Number.isFinite(cals) && cals > 0) {
                applyRatioForCalories(cals, nextRatio);
            }
        }
        setTargetMode(mode);
    };

    const openTargetsModal = () => {
        setTargetCalories(String(calTarget));
        setTargetProtein(String(proteinTarget));
        setTargetCarbs(String(carbsTarget));
        setTargetFats(String(fatsTarget));
        setMacroRatio(computeRatio(proteinTarget, carbsTarget, fatsTarget));
        setTargetMode('ratio');
        setTargetsModalVisible(true);
    };

    const handleSaveTargets = async () => {
        if (!profile?.id) return;
        const cals = Math.round(Number(targetCalories));
        const pro = Math.round(Number(targetProtein));
        const carb = Math.round(Number(targetCarbs));
        const fat = Math.round(Number(targetFats));

        if (
            !Number.isFinite(cals) || cals < 500 || cals > 15000 ||
            !Number.isFinite(pro) || pro < 0 || pro > 1000 ||
            !Number.isFinite(carb) || carb < 0 || carb > 2000 ||
            !Number.isFinite(fat) || fat < 0 || fat > 1000
        ) {
            Alert.alert('Check your targets', 'Enter calories (500–15000) and valid non-negative macro grams.');
            return;
        }

        setSavingTargets(true);
        try {
            const { error } = await ProfileService.updateProfile(profile.id, {
                customCalorieTarget: cals,
                customProteinTarget: pro,
                customCarbsTarget: carb,
                customFatsTarget: fat,
            });
            if (error) throw error;
            setTargetsModalVisible(false);
            onUpdate?.();
        } catch {
            Alert.alert('Could not save targets', 'Try again.');
        } finally {
            setSavingTargets(false);
        }
    };

    const handleResetTargets = async () => {
        if (!profile?.id) return;
        setSavingTargets(true);
        try {
            const { error } = await ProfileService.updateProfile(profile.id, {
                customCalorieTarget: null,
                customProteinTarget: null,
                customCarbsTarget: null,
                customFatsTarget: null,
            });
            if (error) throw error;
            setTargetsModalVisible(false);
            onUpdate?.();
        } catch {
            Alert.alert('Could not reset targets', 'Try again.');
        } finally {
            setSavingTargets(false);
        }
    };

    const handleSave = async () => {
        if (!profile?.id) return;
        setSaving(true);
        try {
            const basics = parseFitnessBasics(age, height, weight);
            if (!basics.age || !basics.height || !basics.weight) {
                Alert.alert('Check your details', 'Enter an age from 13 to 120 and positive height and weight.');
                return;
            }
            const { error } = await ProfileService.updateProfile(profile.id, {
                ...(weightOnly ? { weight: basics.weight } : {
                    ...basics, gender, activityLevel, fitnessGoal,
                    weight: basics.weight === Number(profile.weight) ? undefined : basics.weight,
                }),
            } as any);
            if (error) throw error;
            setModalVisible(false);
            onUpdate?.();
        } catch {
            Alert.alert('Could not update profile', 'Try again.');
        } finally {
            setSaving(false);
        }
    };

    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';

    return (
        <View style={[styles.container, { backgroundColor: cardColor, borderColor }]}>
            {/* Header: Title, Goal Badge, ECG Status Icon */}
            <View style={styles.topRow}>
                <View style={styles.mainInfo}>
                    <ThemedText style={styles.title}>ATHLETE STATUS</ThemedText>
                    <View style={styles.goalBadge}>
                        <ThemedText style={[styles.goalText, { color: '#12B76A' }]}>
                            {goalLabel}
                        </ThemedText>
                    </View>
                </View>

                <IconSymbol name="waveform.path.ecg" size={18} color={primaryColor} />
            </View>

            {/* AI Briefing Message */}
            {briefing ? (
                <View style={styles.briefingBox}>
                    <IconSymbol name="sparkles" size={13} color={accentColor} />
                    <ThemedText style={styles.briefingText} numberOfLines={2}>
                        {briefing}
                    </ThemedText>
                </View>
            ) : null}

            {/* SECTION 1: 4 Body Vitals (Weight, Height, Age & BMI) */}
            <View style={styles.vitalsRow}>
                {vitals.map((vital, index) => (
                    <TouchableOpacity
                        key={vital.label}
                        activeOpacity={vital.editable ? 0.6 : 1}
                        onPress={vital.editable ? () => {
                            setWeightOnly(vital.label === 'WEIGHT');
                            setWeight(String(profile.weight));
                            setHeight(String(profile.height));
                            setAge(String(profile.age));
                            setGender(profile.gender || 'male');
                            setActivityLevel(profile.activityLevel || 'moderate');
                            setFitnessGoal(profile.fitnessGoal || 'maintenance');
                            setModalVisible(true);
                        } : undefined}
                        style={[
                            styles.vitalItem,
                            index < vitals.length - 1 && { borderRightWidth: 1, borderRightColor: borderColor }
                        ]}
                    >
                        <View style={styles.vitalHeader}>
                            <IconSymbol name={vital.icon as any} size={11} color={secondaryText} />
                            <ThemedText style={styles.vitalLabel}>{vital.label}</ThemedText>
                            {vital.editable && (
                                <View style={styles.miniPencilBadge}>
                                    <IconSymbol name="pencil" size={10} color={primaryColor} />
                                </View>
                            )}
                        </View>
                        <View style={styles.vitalValueRow}>
                            <ThemedText style={styles.vitalValue}>{vital.value}</ThemedText>
                            {vital.unit ? <ThemedText style={styles.vitalUnit}>{vital.unit}</ThemedText> : null}
                        </View>
                    </TouchableOpacity>
                ))}
            </View>

            {/* SUBTLE DIVIDER */}
            <View style={[styles.sectionDivider, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]} />

            {/* SECTION 2: Daily Fuel & Macros Bar */}
            {nutritionReady && <View style={styles.fuelRow}>
                {/* Calories Block */}
                <View style={styles.calorieBlock}>
                    <View style={styles.fuelHeaderRow}>
                        <IconSymbol name="flame.fill" size={12} color="#F04438" />
                        <ThemedText style={styles.fuelSectionLabel}>CALORIES</ThemedText>
                        <TouchableOpacity
                            style={styles.miniPencilBadge}
                            onPress={openTargetsModal}
                            activeOpacity={0.7}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            accessibilityRole="button"
                            accessibilityLabel="Edit daily calorie and macro targets"
                        >
                            <IconSymbol name="pencil" size={10} color={primaryColor} />
                        </TouchableOpacity>
                        {hasCustomTargets && (
                            <ThemedText style={[styles.fuelSectionLabel, { color: primaryColor, opacity: 1 }]}>
                                CUSTOM
                            </ThemedText>
                        )}
                    </View>
                    <ThemedText style={styles.fuelValueMain} numberOfLines={1} adjustsFontSizeToFit>
                        {caloriesConsumed}
                        <ThemedText style={[styles.fuelValueTarget, { color: secondaryText }]}> / {calTarget} kcal</ThemedText>
                    </ThemedText>
                    <View style={[styles.miniProgressBarBase, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]}>
                        <View
                            style={[
                                styles.miniProgressBarFill,
                                {
                                    width: `${calPercent}%`,
                                    backgroundColor: calPercent >= 100 ? '#12B76A' : primaryColor
                                }
                            ]}
                        />
                    </View>
                    <ThemedText style={[styles.macroTargetNum, { color: secondaryText, marginTop: 4 }]} numberOfLines={1}>
                        Est. from macros: {estimatedTargetFromMacros} kcal
                    </ThemedText>
                </View>

                {/* Vertical Divider */}
                <View style={[styles.verticalDivider, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]} />

                {/* Macros Block (P / C / F) */}
                <View style={styles.macrosBlock}>
                    <View style={styles.macroPill}>
                        <ThemedText style={[styles.macroTag, { color: '#2E90FA' }]}>PROTEIN</ThemedText>
                        <ThemedText style={styles.macroNum} numberOfLines={1}>
                            {nutritionStats?.protein || 0}
                            <ThemedText style={[styles.macroSub, { color: secondaryText }]}>g</ThemedText>
                        </ThemedText>
                        <ThemedText style={[styles.macroTargetNum, { color: secondaryText }]} numberOfLines={1}>/{proteinTarget}g</ThemedText>
                    </View>
                    <View style={styles.macroPill}>
                        <ThemedText style={[styles.macroTag, { color: '#FDB022' }]}>CARBS</ThemedText>
                        <ThemedText style={styles.macroNum} numberOfLines={1}>
                            {nutritionStats?.carbs || 0}
                            <ThemedText style={[styles.macroSub, { color: secondaryText }]}>g</ThemedText>
                        </ThemedText>
                        <ThemedText style={[styles.macroTargetNum, { color: secondaryText }]} numberOfLines={1}>/{carbsTarget}g</ThemedText>
                    </View>
                    <View style={styles.macroPill}>
                        <ThemedText style={[styles.macroTag, { color: '#12B76A' }]}>FATS</ThemedText>
                        <ThemedText style={styles.macroNum} numberOfLines={1}>
                            {nutritionStats?.fats || 0}
                            <ThemedText style={[styles.macroSub, { color: secondaryText }]}>g</ThemedText>
                        </ThemedText>
                        <ThemedText style={[styles.macroTargetNum, { color: secondaryText }]} numberOfLines={1}>/{fatsTarget}g</ThemedText>
                    </View>
                </View>
            </View>}

            {nutritionReady &&             <View style={[styles.sectionDivider, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]} />}

            {/* SECTION 3: Water Hydration Bar */}
            <View style={styles.waterContainer}>
                <View style={styles.waterTopRow}>
                    <View style={styles.waterLeftGroup}>
                        <IconSymbol name="drop.fill" size={13} color="#2E90FA" />
                        <ThemedText style={styles.waterLabel}>WATER</ThemedText>
                        <ThemedText style={styles.waterValue}>
                            {waterMl} <ThemedText style={styles.waterUnit}>/ {waterGoalMl} ml</ThemedText>
                        </ThemedText>
                    </View>

                    <View style={styles.waterActionGroup}>
                        {onMinusWater && (
                            <TouchableOpacity
                                style={[
                                    styles.waterActionBtn,
                                    { backgroundColor: isDark ? '#222' : '#F2F4F7', borderColor: isDark ? '#333' : '#EAECF0' }
                                ]}
                                onPress={onMinusWater}
                                activeOpacity={0.7}
                                disabled={waterMl <= 0}
                            >
                                <IconSymbol name="minus" size={10} color={waterMl <= 0 ? secondaryText : '#F04438'} />
                                <ThemedText style={[styles.waterActionText, { color: waterMl <= 0 ? secondaryText : '#F04438' }]}>
                                    250ml
                                </ThemedText>
                            </TouchableOpacity>
                        )}

                        {onAddWater && (
                            <TouchableOpacity
                                style={[
                                    styles.waterActionBtn,
                                    { backgroundColor: isDark ? '#182838' : '#EFF8FF', borderColor: '#2E90FA40' }
                                ]}
                                onPress={() => onAddWater(1)}
                                activeOpacity={0.7}
                            >
                                <IconSymbol name="plus" size={10} color="#2E90FA" />
                                <ThemedText style={[styles.waterActionText, { color: '#2E90FA' }]}>
                                    250ml
                                </ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* Full-width Smooth Water Progress Bar */}
                <View style={[styles.waterProgressBase, { backgroundColor: isDark ? '#262626' : '#EAECF0' }]}>
                    <View style={[styles.waterProgressFill, { width: `${waterPercent}%`, backgroundColor: '#2E90FA' }]} />
                </View>
            </View>

            {/* Edit Vitals Bottom Sheet Modal */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.sheetOverlay}
                >
                    <Pressable style={styles.backdrop} onPress={() => setModalVisible(false)} />
                    <View style={[styles.sheetContent, { backgroundColor: cardColor, borderColor }]}>
                        {/* Drag Handle Indicator */}
                        <View style={styles.handleBar} />

                        {/* Sheet Header */}
                        <View style={styles.sheetHeader}>
                            <View>
                                <ThemedText style={styles.sheetTitle}>{weightOnly ? 'Log Weight' : 'Edit Vitals'}</ThemedText>
                                <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                    {weightOnly ? 'Save today’s measurement, even if unchanged.' : 'Keep your weight, height, and age up to date'}
                                </ThemedText>
                            </View>
                            <TouchableOpacity
                                style={styles.closeBtn}
                                onPress={() => setModalVisible(false)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <IconSymbol name="xmark" size={20} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        {/* Form Inputs */}
                        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }} contentContainerStyle={styles.formContainer}>
                            {/* Weight */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>BODY WEIGHT</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <IconSymbol name="scalemass.fill" size={16} color={secondaryText} />
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="e.g. 72.5"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="decimal-pad"
                                        value={weight}
                                        onChangeText={setWeight}
                                    />
                                    <ThemedText style={styles.unitTag}>kg</ThemedText>
                                </View>
                            </View>

                            {!weightOnly && <>
                            {/* Height */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>HEIGHT</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <IconSymbol name="ruler.fill" size={16} color={secondaryText} />
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="e.g. 178"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="numeric"
                                        value={height}
                                        onChangeText={setHeight}
                                    />
                                    <ThemedText style={styles.unitTag}>cm</ThemedText>
                                </View>
                            </View>

                            {/* Age */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>AGE</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <IconSymbol name="person.fill" size={16} color={secondaryText} />
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="e.g. 24"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="numeric"
                                        value={age}
                                        onChangeText={setAge}
                                    />
                                    <ThemedText style={styles.unitTag}>years</ThemedText>
                                </View>
                            </View>

                            {/* Gender */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>GENDER</ThemedText>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    {(['male', 'female'] as const).map((g) => (
                                        <TouchableOpacity
                                            key={g}
                                            style={[
                                                styles.chipOption,
                                                { flex: 1, backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor },
                                                gender === g && { borderColor: primaryColor, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }
                                            ]}
                                            onPress={() => setGender(g)}
                                        >
                                            <ThemedText style={[styles.chipText, gender === g && { color: primaryColor, fontWeight: '700' }]}>
                                                {g.toUpperCase()}
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {/* Activity Level */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>ACTIVITY LEVEL</ThemedText>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                                    {[
                                        { id: 'sedentary', label: 'Sedentary' },
                                        { id: 'light', label: 'Light' },
                                        { id: 'moderate', label: 'Moderate' },
                                        { id: 'active', label: 'Active' },
                                        { id: 'very_active', label: 'Very Active' },
                                    ].map((item) => (
                                        <TouchableOpacity
                                            key={item.id}
                                            style={[
                                                styles.chipOption,
                                                { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor },
                                                activityLevel === item.id && { borderColor: primaryColor, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }
                                            ]}
                                            onPress={() => setActivityLevel(item.id)}
                                        >
                                            <ThemedText style={[styles.chipText, activityLevel === item.id && { color: primaryColor, fontWeight: '700' }]}>
                                                {item.label}
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>

                            {/* Fitness Goal */}
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>FITNESS GOAL</ThemedText>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                                    {[
                                        { id: 'fat_loss', label: 'Fat Loss' },
                                        { id: 'muscle_gain', label: 'Muscle Gain' },
                                        { id: 'strength', label: 'Strength' },
                                        { id: 'maintenance', label: 'Maintenance' },
                                    ].map((item) => (
                                        <TouchableOpacity
                                            key={item.id}
                                            style={[
                                                styles.chipOption,
                                                { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor },
                                                fitnessGoal === item.id && { borderColor: primaryColor, backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }
                                            ]}
                                            onPress={() => setFitnessGoal(item.id)}
                                        >
                                            <ThemedText style={[styles.chipText, fitnessGoal === item.id && { color: primaryColor, fontWeight: '700' }]}>
                                                {item.label}
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>

                            </>}
                            {/* Live BMI Preview Card */}
                            <View style={[styles.bmiPreviewCard, { backgroundColor: isDark ? '#1C1C1E' : '#F2F4F7' }]}>
                                <ThemedText style={{ fontSize: 13, fontWeight: '700' }}>Calculated BMI</ThemedText>
                                <ThemedText style={{ fontSize: 16, fontWeight: '900', color: primaryColor }}>
                                    {previewBmi}
                                </ThemedText>
                            </View>

                            {/* Save Action Button */}
                            <TouchableOpacity
                                style={[styles.saveBtn, { backgroundColor: primaryColor }]}
                                onPress={handleSave}
                                disabled={saving}
                                activeOpacity={0.8}
                            >
                                {saving ? (
                                    <ActivityIndicator color={activeBtnTextColor} />
                                ) : (
                                    <ThemedText style={[styles.saveBtnText, { color: activeBtnTextColor }]}>
                                        {weightOnly ? 'Log Weight' : 'Save Changes'}
                                    </ThemedText>
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* EDIT DAILY TARGETS MODAL */}
            <Modal
                visible={targetsModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setTargetsModalVisible(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.sheetOverlay}
                >
                    <Pressable style={styles.backdrop} onPress={() => setTargetsModalVisible(false)} />
                    <View style={[styles.sheetContent, { backgroundColor: cardColor, borderColor }]}>
                        <View style={styles.handleBar} />
                        <View style={styles.sheetHeader}>
                            <View>
                                <ThemedText style={styles.sheetTitle}>Edit Daily Targets</ThemedText>
                                <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                    Synced across all your devices
                                </ThemedText>
                            </View>
                            <TouchableOpacity
                                onPress={() => setTargetsModalVisible(false)}
                                style={styles.closeBtn}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <IconSymbol name="xmark" size={20} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={{ flexShrink: 1 }}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={[styles.formContainer, { paddingBottom: 8 }]}
                        >
                            {/* Ratio / Free Mode Toggle */}
                            <View style={{ gap: 6 }}>
                                <View style={{ flexDirection: 'row', borderRadius: 12, padding: 3, backgroundColor: isDark ? '#1C1C1E' : '#F2F4F7', borderWidth: 1, borderColor }}>
                                    {([
                                        { key: 'ratio', label: 'Ratio (Auto)' },
                                        { key: 'free', label: 'Free (Manual)' },
                                    ] as const).map(({ key, label }) => {
                                        const active = targetMode === key;
                                        return (
                                            <TouchableOpacity
                                                key={key}
                                                onPress={() => switchTargetMode(key)}
                                                activeOpacity={0.8}
                                                accessibilityRole="tab"
                                                accessibilityState={{ selected: active }}
                                                style={{
                                                    flex: 1,
                                                    minHeight: 38,
                                                    borderRadius: 9,
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    backgroundColor: active ? primaryColor : 'transparent',
                                                }}
                                            >
                                                <ThemedText style={{ fontSize: 12, fontWeight: '800', color: active ? activeBtnTextColor : secondaryText }}>
                                                    {label}
                                                </ThemedText>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                                <ThemedText style={{ fontSize: 11, color: secondaryText }}>
                                    {targetMode === 'ratio'
                                        ? `Macros auto-scale to calories (${Math.round(macroRatio.protein * 100)}% P · ${Math.round(macroRatio.carbs * 100)}% C · ${Math.round(macroRatio.fats * 100)}% F)`
                                        : 'Edit calories and each macro independently'}
                                </ThemedText>
                                {targetMode === 'ratio' && (
                                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                                        {([
                                            { label: 'Bulk', p: 0.25, c: 0.50, f: 0.25 },
                                            { label: 'Balanced', p: 0.30, c: 0.40, f: 0.30 },
                                            { label: 'Cut', p: 0.35, c: 0.40, f: 0.25 },
                                            { label: 'Low Carb', p: 0.35, c: 0.25, f: 0.40 },
                                        ] as const).map((preset) => {
                                            const isSelected =
                                                Math.round(macroRatio.protein * 100) === Math.round(preset.p * 100) &&
                                                Math.round(macroRatio.carbs * 100) === Math.round(preset.c * 100) &&
                                                Math.round(macroRatio.fats * 100) === Math.round(preset.f * 100);
                                            return (
                                                <TouchableOpacity
                                                    key={preset.label}
                                                    onPress={() => {
                                                        const nextRatio = { protein: preset.p, carbs: preset.c, fats: preset.f };
                                                        setMacroRatio(nextRatio);
                                                        const cals = Number(targetCalories);
                                                        if (Number.isFinite(cals) && cals > 0) {
                                                            applyRatioForCalories(cals, nextRatio);
                                                        }
                                                    }}
                                                    activeOpacity={0.75}
                                                    style={[
                                                        styles.chipOption,
                                                        {
                                                            borderColor: isSelected ? primaryColor : borderColor,
                                                            backgroundColor: isSelected
                                                                ? (isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.06)')
                                                                : 'transparent',
                                                            paddingHorizontal: 10,
                                                            paddingVertical: 6,
                                                        },
                                                    ]}
                                                >
                                                    <ThemedText
                                                        style={[
                                                            styles.chipText,
                                                            {
                                                                fontSize: 11,
                                                                fontWeight: isSelected ? '800' : '600',
                                                                color: isSelected ? primaryColor : secondaryText,
                                                            },
                                                        ]}
                                                    >
                                                        {preset.label} {Math.round(preset.p * 100)}/{Math.round(preset.c * 100)}/{Math.round(preset.f * 100)}
                                                    </ThemedText>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                )}
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>DAILY CALORIES</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor }]}>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        keyboardType="numeric"
                                        value={targetCalories}
                                        onChangeText={handleCalorieTargetChange}
                                        placeholder="2200"
                                        placeholderTextColor={secondaryText}
                                    />
                                    <ThemedText style={styles.unitTag}>kcal</ThemedText>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>PROTEIN</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, opacity: targetMode === 'ratio' ? 0.65 : 1 }]}>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        keyboardType="numeric"
                                        value={targetProtein}
                                        onChangeText={setTargetProtein}
                                        editable={targetMode === 'free'}
                                        placeholder="150"
                                        placeholderTextColor={secondaryText}
                                    />
                                    <ThemedText style={styles.unitTag}>g</ThemedText>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>CARBS</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, opacity: targetMode === 'ratio' ? 0.65 : 1 }]}>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        keyboardType="numeric"
                                        value={targetCarbs}
                                        onChangeText={setTargetCarbs}
                                        editable={targetMode === 'free'}
                                        placeholder="220"
                                        placeholderTextColor={secondaryText}
                                    />
                                    <ThemedText style={styles.unitTag}>g</ThemedText>
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>FATS</ThemedText>
                                <View style={[styles.inputBox, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, opacity: targetMode === 'ratio' ? 0.65 : 1 }]}>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        keyboardType="numeric"
                                        value={targetFats}
                                        onChangeText={setTargetFats}
                                        editable={targetMode === 'free'}
                                        placeholder="65"
                                        placeholderTextColor={secondaryText}
                                    />
                                    <ThemedText style={styles.unitTag}>g</ThemedText>
                                </View>
                            </View>

                            <View style={[styles.bmiPreviewCard, { backgroundColor: isDark ? '#1C1C1E' : '#F2F4F7' }]}>
                                <View>
                                    <ThemedText style={[styles.inputLabel, { marginBottom: 2 }]}>EST. CALORIES FROM MACROS</ThemedText>
                                    <ThemedText style={{ fontSize: 11, color: secondaryText }}>
                                        (P×4) + (C×4) + (F×9)
                                    </ThemedText>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                    <ThemedText style={{ fontSize: 17, fontWeight: '900', color: primaryColor }}>
                                        {previewEstimatedCalories} kcal
                                    </ThemedText>
                                    <TouchableOpacity
                                        onPress={() => setTargetCalories(String(previewEstimatedCalories))}
                                        disabled={previewEstimatedCalories < 500 || previewEstimatedCalories > 15000}
                                        style={[
                                            styles.chipOption,
                                            {
                                                borderColor: primaryColor,
                                                paddingHorizontal: 10,
                                                paddingVertical: 5,
                                                opacity: previewEstimatedCalories < 500 || previewEstimatedCalories > 15000 ? 0.4 : 1,
                                            },
                                        ]}
                                        activeOpacity={0.75}
                                        accessibilityRole="button"
                                        accessibilityLabel="Use estimated calories from macros as daily target"
                                    >
                                        <ThemedText style={{ fontSize: 11, fontWeight: '800', color: primaryColor }}>
                                            Use
                                        </ThemedText>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <TouchableOpacity
                                style={[styles.saveBtn, { backgroundColor: primaryColor, opacity: savingTargets ? 0.6 : 1 }]}
                                onPress={() => void handleSaveTargets()}
                                disabled={savingTargets}
                                activeOpacity={0.8}
                            >
                                {savingTargets ? (
                                    <ActivityIndicator color={activeBtnTextColor} />
                                ) : (
                                    <ThemedText style={[styles.saveBtnText, { color: activeBtnTextColor }]}>
                                        Save Targets
                                    </ThemedText>
                                )}
                            </TouchableOpacity>

                            {hasCustomTargets && (
                                <TouchableOpacity
                                    style={[styles.chipOption, { borderColor, minHeight: 44 }]}
                                    onPress={() => void handleResetTargets()}
                                    disabled={savingTargets}
                                    activeOpacity={0.75}
                                >
                                    <ThemedText style={[styles.chipText, { color: secondaryText, fontWeight: '700' }]}>
                                        Reset to Auto Calculation
                                    </ThemedText>
                                </TouchableOpacity>
                            )}
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    mainInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.8,
        opacity: 0.6,
    },
    goalBadge: {
        backgroundColor: 'rgba(18, 183, 106, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    goalText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.4,
    },
    briefingBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
    },
    briefingText: {
        fontSize: 12,
        fontWeight: '600',
        opacity: 0.85,
        flex: 1,
    },
    vitalsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    vitalItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        gap: 3,
    },
    vitalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    miniPencilBadge: {
        padding: 1,
    },
    vitalLabel: {
        fontSize: 9,
        fontWeight: '800',
        opacity: 0.55,
        letterSpacing: 0.4,
    },
    vitalValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 2,
    },
    vitalValue: {
        fontSize: 15,
        fontWeight: '900',
    },
    vitalUnit: {
        fontSize: 9,
        fontWeight: '700',
        opacity: 0.5,
    },
    sectionDivider: {
        height: 1,
        width: '100%',
    },
    fuelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    calorieBlock: {
        flex: 1.1,
        gap: 3,
    },
    fuelHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    fuelSectionLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
        opacity: 0.6,
    },
    fuelValueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 3,
    },
    fuelValueMain: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '900',
    },
    fuelValueTarget: {
        fontSize: 11,
        lineHeight: 16,
        fontWeight: '700',
    },
    miniProgressBarBase: {
        height: 4,
        borderRadius: 2,
        overflow: 'hidden',
        marginTop: 2,
    },
    miniProgressBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    verticalDivider: {
        width: 1,
        height: 38,
    },
    macrosBlock: {
        flex: 1.5,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 4,
    },
    macroPill: {
        alignItems: 'center',
        flex: 1,
        gap: 1,
    },
    macroTag: {
        fontSize: 9,
        lineHeight: 12,
        fontWeight: '900',
        letterSpacing: 0.3,
    },
    macroNum: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '900',
    },
    macroSub: {
        fontSize: 10,
        lineHeight: 14,
        fontWeight: '700',
    },
    macroTargetNum: {
        fontSize: 10,
        lineHeight: 14,
        fontWeight: '700',
    },
    waterContainer: {
        gap: 6,
    },
    waterTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    waterLeftGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    waterLabel: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.4,
        opacity: 0.6,
    },
    waterValue: {
        fontSize: 12,
        fontWeight: '900',
    },
    waterUnit: {
        fontSize: 9,
        fontWeight: '700',
        opacity: 0.5,
    },
    waterProgressBase: {
        height: 4,
        width: '100%',
        borderRadius: 2,
        overflow: 'hidden',
    },
    waterProgressFill: {
        height: '100%',
        borderRadius: 2,
    },
    waterActionGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    waterActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 8,
        borderWidth: 1,
    },
    waterActionText: {
        fontSize: 9,
        fontWeight: '800',
    },
    sheetOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    sheetContent: {
        maxHeight: '88%',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        padding: 24,
        paddingBottom: Platform.OS === 'ios' ? 40 : 28,
        gap: 14,
    },
    handleBar: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(150, 150, 150, 0.4)',
        alignSelf: 'center',
        marginBottom: 4,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    sheetTitle: {
        fontSize: 20,
        fontWeight: '900',
    },
    closeBtn: {
        padding: 4,
    },
    formContainer: {
        gap: 14,
    },
    inputGroup: {
        gap: 6,
    },
    inputLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.5,
        opacity: 0.6,
    },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 14,
        height: 48,
        gap: 10,
    },
    textInput: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
    },
    unitTag: {
        fontSize: 12,
        fontWeight: '700',
        opacity: 0.5,
    },
    bmiPreviewCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginTop: 4,
    },
    saveBtn: {
        height: 50,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    saveBtnText: {
        fontSize: 15,
        fontWeight: '800',
    },
    chipOption: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipText: {
        fontSize: 12,
        fontWeight: '600',
    },
});
