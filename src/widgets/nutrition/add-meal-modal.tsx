import { NUTRITION_DEFAULTS } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { NutritionService } from '@/services/nutrition.service';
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
    useColorScheme,
    View,
} from 'react-native';

interface AddMealModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: () => void;
    mealType?: string;
}

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export function AddMealModal({ visible, onClose, onSuccess, mealType: defaultMealType }: AddMealModalProps) {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [calories, setCalories] = useState('');
    const [protein, setProtein] = useState('');
    const [carbs, setCarbs] = useState('');
    const [fats, setFats] = useState('');
    const [mealType, setMealType] = useState(defaultMealType || 'Breakfast');
    const [wasVisible, setWasVisible] = useState(false);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setMealType(defaultMealType || 'Breakfast');
    }
    const [saving, setSaving] = useState(false);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');

    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';

    const handleSave = async () => {
        if (!user || !name.trim()) return;

        setSaving(true);
        try {
            if ([calories, protein, carbs, fats].some(field => !Number.isFinite(Number(field)) || Number(field) < 0)) {
                throw new Error('Enter non-negative amounts.');
            }
            const { error } = await NutritionService.addLog({
                user_id: user.id,
                name: name.trim(),
                calories: parseInt(calories) || 0,
                protein: parseFloat(protein) || 0,
                carbs: parseFloat(carbs) || 0,
                fats: parseFloat(fats) || 0,
                meal_type: mealType,
            });

            if (error) throw error;
            // Reset form
            setName('');
            setCalories('');
            setProtein('');
            setCarbs('');
            setFats('');

            onSuccess();
            onClose();
        } catch {
            Alert.alert('Meal could not be saved', 'Check the amounts and connection, then try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.overlay}
            >
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={[styles.sheet, { backgroundColor: cardColor, borderColor }]}>
                    <View style={styles.handleBar} />

                    <View style={styles.header}>
                        <View>
                            <ThemedText style={styles.title}>Log Meal</ThemedText>
                            <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                Record calories and macronutrients
                            </ThemedText>
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <IconSymbol name="xmark" size={20} color={secondaryText} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollBody}>
                        {/* Meal Type Pills */}
                        <View style={styles.mealTypeRow}>
                            {MEAL_TYPES.map((type) => {
                                const isSelected = mealType === type;
                                return (
                                    <TouchableOpacity
                                        key={type}
                                        style={[
                                            styles.mealTypePill,
                                            {
                                                borderColor: isSelected ? primaryColor : borderColor,
                                                backgroundColor: isSelected ? primaryColor : (isDark ? '#1C1C1E' : '#F2F4F7')
                                            }
                                        ]}
                                        onPress={() => setMealType(type)}
                                    >
                                        <ThemedText style={[
                                            styles.mealTypePillText,
                                            { color: isSelected ? activeBtnTextColor : secondaryText }
                                        ]}>
                                            {type}
                                        </ThemedText>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Food Name */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>FOOD NAME *</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor }]}
                                placeholder="e.g., Grilled Chicken Salad"
                                placeholderTextColor={secondaryText}
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        {/* Calories & Protein Row */}
                        <View style={styles.row}>
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>CALORIES (KCAL)</ThemedText>
                                <TextInput
                                    style={[styles.input, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor }]}
                                    placeholder={NUTRITION_DEFAULTS.defaultMealCalories.toString()}
                                    placeholderTextColor={secondaryText}
                                    keyboardType="numeric"
                                    value={calories}
                                    onChangeText={setCalories}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>PROTEIN (G)</ThemedText>
                                <TextInput
                                    style={[styles.input, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor }]}
                                    placeholder="25"
                                    placeholderTextColor={secondaryText}
                                    keyboardType="numeric"
                                    value={protein}
                                    onChangeText={setProtein}
                                />
                            </View>
                        </View>

                        {/* Carbs & Fats Row */}
                        <View style={styles.row}>
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>CARBS (G)</ThemedText>
                                <TextInput
                                    style={[styles.input, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor }]}
                                    placeholder="30"
                                    placeholderTextColor={secondaryText}
                                    keyboardType="numeric"
                                    value={carbs}
                                    onChangeText={setCarbs}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>FATS (G)</ThemedText>
                                <TextInput
                                    style={[styles.input, { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor }]}
                                    placeholder="10"
                                    placeholderTextColor={secondaryText}
                                    keyboardType="numeric"
                                    value={fats}
                                    onChangeText={setFats}
                                />
                            </View>
                        </View>
                    </ScrollView>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.saveButton, { backgroundColor: primaryColor }]}
                        onPress={handleSave}
                        disabled={saving || !name.trim()}
                        activeOpacity={0.8}
                    >
                        {saving ? (
                            <ActivityIndicator color={activeBtnTextColor} />
                        ) : (
                            <ThemedText style={[styles.saveButtonText, { color: activeBtnTextColor }]}>
                                Save Meal
                            </ThemedText>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0,0,0,0.55)',
    },
    sheet: {
        maxHeight: '88%',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        borderTopWidth: 1,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        padding: 20,
        paddingBottom: Platform.OS === 'ios' ? 36 : 24,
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
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    title: {
        fontSize: 20,
        fontWeight: '900',
    },
    scrollBody: {
        gap: 14,
        paddingBottom: 10,
    },
    mealTypeRow: {
        flexDirection: 'row',
        gap: 8,
        flexWrap: 'wrap',
    },
    mealTypePill: {
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 14,
        borderWidth: 1,
    },
    mealTypePillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 14,
        fontSize: 15,
        fontWeight: '600',
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    inputGroup: {
        flex: 1,
        gap: 6,
    },
    label: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.5,
        opacity: 0.6,
    },
    saveButton: {
        height: 50,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 4,
    },
    saveButtonText: {
        fontWeight: '800',
        fontSize: 15,
    },
});
