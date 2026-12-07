import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { ActivityLevel, FitnessCalculator, FitnessGoal } from '@/utils/fitness-calculator.util';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parseFitnessBasics } from './fitness-basics';

interface MyFitnessSetupProps {
    userId: string;
    onComplete: () => void;
}

export function MyFitnessSetup({ userId, onComplete }: MyFitnessSetupProps) {
    const insets = useSafeAreaInsets();
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const bgColor = useThemeColor({}, 'background');

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [saveError, setSaveError] = useState(false);

    // Form State
    const [age, setAge] = useState('');
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [gender, setGender] = useState<'male' | 'female'>('male');
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate');
    const [goal, setGoal] = useState<FitnessGoal>('maintenance');

    const { age: ageValue, height: heightValue, weight: weightValue } = parseFitnessBasics(age, height, weight);
    const ageInvalid = ageValue === null;
    const heightInvalid = heightValue === null;
    const weightInvalid = weightValue === null;
    const invalid = ageInvalid || heightInvalid || weightInvalid;
    const validationMessage = (message: string) => (
        <ThemedText accessibilityRole="alert" style={{ color: '#B42318', marginTop: 4 }}>{message}</ThemedText>
    );

    const handleNext = () => {
        if (step === 1 && invalid) {
            setShowErrors(true);
            return;
        }
        setStep(s => s + 1);
    };
    const handleBack = () => setStep(s => Math.max(1, s - 1));

    const handleSave = async () => {
        if (invalid) {
            setShowErrors(true);
            setStep(1);
            return;
        }
        setSaveError(false);
        setLoading(true);
        try {
            const updates = {
                age: ageValue,
                height: heightValue,
                weight: weightValue,
                gender,
                activityLevel,
                fitnessGoal: goal,
                equipmentAccess: ['gym'] // Defaulting for now
            };

            const { error } = await ProfileService.updateProfile(userId, updates as any);
            if (!error) {
                onComplete();
            } else {
                console.error('Save error:', error);
                setSaveError(true);
            }
        } catch (err) {
            console.error('Setup error:', err);
            setSaveError(true);
        } finally {
            setLoading(false);
        }
    };

    const renderStep1 = () => (
        <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <ThemedText type="title" style={styles.title}>The Basics</ThemedText>
            <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                We need these to calculate your BMI and caloric needs.
            </ThemedText>

            <View style={styles.inputGroup}>
                <ThemedText style={styles.label}>AGE</ThemedText>
                <TextInput
                    style={[styles.input, { backgroundColor: cardBg, borderColor, color: textColor }]}
                    placeholder="e.g. 25"
                    placeholderTextColor={secondaryText}
                    keyboardType="numeric"
                    value={age}
                    accessibilityLabel="Age"
                    onChangeText={setAge}
                />
                {showErrors && ageInvalid && validationMessage('Enter an age from 13 to 120.')}
            </View>

            <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                    <ThemedText style={styles.label}>HEIGHT (CM)</ThemedText>
                    <TextInput
                        style={[styles.input, { backgroundColor: cardBg, borderColor, color: textColor }]}
                        placeholder="175"
                        placeholderTextColor={secondaryText}
                        keyboardType="numeric"
                        value={height}
                        accessibilityLabel="Height in centimeters"
                        onChangeText={setHeight}
                    />
                    {showErrors && heightInvalid && validationMessage('Enter a height above zero.')}
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                    <ThemedText style={styles.label}>WEIGHT (KG)</ThemedText>
                    <TextInput
                        style={[styles.input, { backgroundColor: cardBg, borderColor, color: textColor }]}
                        placeholder="72"
                        placeholderTextColor={secondaryText}
                        keyboardType="numeric"
                        value={weight}
                        accessibilityLabel="Weight in kilograms"
                        onChangeText={setWeight}
                    />
                    {showErrors && weightInvalid && validationMessage('Enter a weight above zero.')}
                </View>
            </View>

            <View style={styles.inputGroup}>
                <ThemedText style={styles.label}>GENDER</ThemedText>
                <View style={styles.row}>
                    <TouchableOpacity
                        style={[
                            styles.optionCard,
                            { flex: 1, marginRight: 10, backgroundColor: cardBg, borderColor, paddingVertical: 12 },
                            gender === 'male' && { borderColor: primaryColor, borderWidth: 2 }
                        ]}
                        onPress={() => setGender('male')}
                    >
                        <ThemedText style={[styles.optionTitle, { textAlign: 'center' }]}>Male</ThemedText>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.optionCard,
                            { flex: 1, backgroundColor: cardBg, borderColor, paddingVertical: 12 },
                            gender === 'female' && { borderColor: primaryColor, borderWidth: 2 }
                        ]}
                        onPress={() => setGender('female')}
                    >
                        <ThemedText style={[styles.optionTitle, { textAlign: 'center' }]}>Female</ThemedText>
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );

    const renderStep2 = () => (
        <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <ThemedText type="title" style={styles.title}>Lifestyle</ThemedText>
            <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                How active are you in a typical week?
            </ThemedText>

            <View style={styles.optionList}>
                {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as ActivityLevel[]).map(level => (
                    <TouchableOpacity
                        key={level}
                        style={[
                            styles.optionCard,
                            { backgroundColor: cardBg, borderColor },
                            activityLevel === level && { borderColor: primaryColor, borderWidth: 2 }
                        ]}
                        onPress={() => setActivityLevel(level)}
                        activeOpacity={0.7}
                    >
                        <ThemedText style={[styles.optionTitle, activityLevel === level && { color: primaryColor }]}>
                            {level.replace('_', ' ').toUpperCase()}
                        </ThemedText>
                        <ThemedText style={styles.optionDesc}>
                            {level === 'sedentary' ? 'Desk job, little exercise' :
                                level === 'light' ? 'Light exercise 1-3 days/week' :
                                    level === 'moderate' ? 'Exercise 3-5 days/week' :
                                        level === 'active' ? 'Hard exercise 6-7 days/week' :
                                            'High intensity training daily'}
                        </ThemedText>
                    </TouchableOpacity>
                ))}
            </View>
        </Animated.View>
    );

    const renderStep3 = () => (
        <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <ThemedText type="title" style={styles.title}>Ultimate Goal</ThemedText>
            <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                What are you working towards?
            </ThemedText>

            <View style={styles.optionList}>
                {(['fat_loss', 'muscle_gain', 'strength', 'maintenance'] as FitnessGoal[]).map(g => (
                    <TouchableOpacity
                        key={g}
                        style={[
                            styles.optionCard,
                            { backgroundColor: cardBg, borderColor },
                            goal === g && { borderColor: primaryColor, borderWidth: 2 }
                        ]}
                        onPress={() => setGoal(g)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.goalHeader}>
                            <IconSymbol
                                name={g === 'fat_loss' ? 'flame.fill' : g === 'muscle_gain' ? 'bolt.fill' : 'dumbbell.fill'}
                                size={20}
                                color={goal === g ? primaryColor : secondaryText}
                            />
                            <ThemedText style={[styles.optionTitle, { marginLeft: 10 }, goal === g && { color: primaryColor }]}>
                                {g.replace('_', ' ').toUpperCase()}
                            </ThemedText>
                        </View>
                    </TouchableOpacity>
                ))}
            </View>
        </Animated.View>
    );

    const renderStep4 = () => {
        if (invalid) return null;
        const bmr = FitnessCalculator.calculateBMR(weightValue, heightValue, ageValue, gender);
        const tdee = FitnessCalculator.calculateTDEE(bmr, activityLevel);
        const macros = FitnessCalculator.suggestMacros(tdee, goal, weightValue);

        return (
            <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
                <ThemedText type="title" style={styles.title}>Your Blueprint</ThemedText>
                <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                    Based on your input, here are your calculated daily targets.
                </ThemedText>

                <View style={[styles.summaryCard, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.summaryItem}>
                        <ThemedText style={styles.summaryLabel}>DAILY CALORIES</ThemedText>
                        <ThemedText style={[styles.summaryValue, { color: primaryColor }]}>{macros.calories} kcal</ThemedText>
                    </View>

                    <View style={styles.macroRow}>
                        <View style={styles.macroItem}>
                            <ThemedText style={styles.macroValue}>{macros.protein}g</ThemedText>
                            <ThemedText style={styles.macroLabel}>PROTEIN</ThemedText>
                        </View>
                        <View style={styles.macroItem}>
                            <ThemedText style={styles.macroValue}>{macros.carbs}g</ThemedText>
                            <ThemedText style={styles.macroLabel}>CARBS</ThemedText>
                        </View>
                        <View style={styles.macroItem}>
                            <ThemedText style={styles.macroValue}>{macros.fats}g</ThemedText>
                            <ThemedText style={styles.macroLabel}>FATS</ThemedText>
                        </View>
                    </View>
                </View>

                <ThemedText style={[styles.disclaimer, { color: secondaryText }]}>
                    These are estimates. You can always fine-tune these later in your settings.
                </ThemedText>
            </Animated.View>
        );
    };

    return (
        <View style={[styles.wrapper, { backgroundColor: bgColor, paddingTop: Math.max(insets.top, 16) }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardContainer}
            >
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={handleBack}
                        disabled={step === 1}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <IconSymbol name="chevron.left" size={24} color={step === 1 ? 'transparent' : textColor} />
                    </TouchableOpacity>
                    <View style={styles.progressBase}>
                        <View style={[styles.progressFill, { width: `${(step / 4) * 100}%`, backgroundColor: primaryColor }]} />
                    </View>
                    <View style={{ width: 24 }} />
                </View>

                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: 24 }
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {step === 1 && renderStep1()}
                    {step === 2 && renderStep2()}
                    {step === 3 && renderStep3()}
                    {step === 4 && renderStep4()}
                </ScrollView>

                <View
                    style={[
                        styles.footer,
                        {
                            backgroundColor: bgColor,
                            paddingBottom:
                                Platform.OS === 'web'
                                    ? Math.max(insets.bottom, 16)
                                    : Math.max(insets.bottom, 10) + 64,
                        },
                    ]}
                >
                    {step === 4 && saveError && validationMessage('Could not save your fitness setup. Please try again.')}
                    <TouchableOpacity
                        style={[
                            styles.btn,
                            { backgroundColor: primaryColor },
                            loading && { opacity: 0.7 }
                        ]}
                        onPress={step === 4 ? handleSave : handleNext}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <ThemedText style={styles.btnText}>
                                {step === 4 ? 'START MY JOURNEY' : 'CONTINUE'}
                            </ThemedText>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
    },
    keyboardContainer: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 25,
        marginBottom: 20,
    },
    progressBase: {
        height: 6,
        width: 150,
        backgroundColor: 'rgba(0,0,0,0.08)',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 25,
    },
    stepContainer: {
        flex: 1,
    },
    title: {
        fontSize: 30,
        fontWeight: '900',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        marginBottom: 24,
        lineHeight: 22,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 12,
        fontWeight: '900',
        marginBottom: 8,
        opacity: 0.6,
        letterSpacing: 1,
    },
    input: {
        height: 56,
        borderRadius: 16,
        borderWidth: 1,
        paddingHorizontal: 16,
        fontSize: 18,
        fontWeight: '700',
    },
    row: {
        flexDirection: 'row',
    },
    optionList: {
        gap: 12,
    },
    optionCard: {
        padding: 16,
        borderRadius: 18,
        borderWidth: 1,
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: '900',
    },
    optionDesc: {
        fontSize: 12,
        opacity: 0.6,
        marginTop: 4,
    },
    goalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    summaryCard: {
        padding: 24,
        borderRadius: 24,
        borderWidth: 1,
        marginTop: 10,
    },
    summaryItem: {
        alignItems: 'center',
        marginBottom: 24,
    },
    summaryLabel: {
        fontSize: 12,
        fontWeight: '900',
        opacity: 0.5,
        letterSpacing: 1,
    },
    summaryValue: {
        fontSize: 36,
        fontWeight: '900',
        marginTop: 5,
    },
    macroRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
        paddingTop: 20,
    },
    macroItem: {
        alignItems: 'center',
    },
    macroValue: {
        fontSize: 20,
        fontWeight: '900',
    },
    macroLabel: {
        fontSize: 10,
        fontWeight: '900',
        opacity: 0.5,
        marginTop: 4,
    },
    disclaimer: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 20,
        lineHeight: 18,
    },
    footer: {
        paddingHorizontal: 25,
        paddingTop: 12,
    },
    btn: {
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    btnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
    },
});
