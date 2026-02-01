import { NUTRITION_DEFAULTS } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { NutritionService } from '@/services/nutrition.service';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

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
    const [saving, setSaving] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');

    const handleSave = async () => {
        if (!user || !name.trim()) return;

        setSaving(true);
        await NutritionService.addMealLog({
            user_id: user.id,
            name: name.trim(),
            calories: parseInt(calories) || 0,
            protein: parseFloat(protein) || 0,
            carbs: parseFloat(carbs) || 0,
            fats: parseFloat(fats) || 0,
            meal_type: mealType,
        });
        setSaving(false);

        // Reset form
        setName('');
        setCalories('');
        setProtein('');
        setCarbs('');
        setFats('');

        onSuccess();
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="fade">
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.modal, { backgroundColor: cardColor }]} onPress={e => e.stopPropagation()}>
                    <View style={styles.header}>
                        <ThemedText style={styles.title}>Add Meal</ThemedText>
                        <TouchableOpacity onPress={onClose}>
                            <IconSymbol name="xmark" size={24} color={secondaryText} />
                        </TouchableOpacity>
                    </View>

                    {/* Meal Type Pills */}
                    <View style={styles.mealTypeRow}>
                        {MEAL_TYPES.map((type) => (
                            <TouchableOpacity
                                key={type}
                                style={[
                                    styles.mealTypePill,
                                    { borderColor: mealType === type ? primaryColor : borderColor },
                                    mealType === type && { backgroundColor: primaryColor }
                                ]}
                                onPress={() => setMealType(type)}
                            >
                                <ThemedText style={[
                                    styles.mealTypePillText,
                                    { color: mealType === type ? '#FFF' : secondaryText }
                                ]}>
                                    {type}
                                </ThemedText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Form Fields */}
                    <TextInput
                        style={[styles.input, { backgroundColor: bgColor, borderColor, color: textColor }]}
                        placeholder="Food name (e.g., Grilled Chicken)"
                        placeholderTextColor={secondaryText}
                        value={name}
                        onChangeText={setName}
                    />

                    <View style={styles.row}>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Calories</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: bgColor, borderColor, color: textColor }]}
                                placeholder={NUTRITION_DEFAULTS.defaultMealCalories.toString()}
                                placeholderTextColor={secondaryText}
                                keyboardType="numeric"
                                value={calories}
                                onChangeText={setCalories}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Protein (g)</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: bgColor, borderColor, color: textColor }]}
                                placeholder="25"
                                placeholderTextColor={secondaryText}
                                keyboardType="numeric"
                                value={protein}
                                onChangeText={setProtein}
                            />
                        </View>
                    </View>

                    <View style={styles.row}>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Carbs (g)</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: bgColor, borderColor, color: textColor }]}
                                placeholder="30"
                                placeholderTextColor={secondaryText}
                                keyboardType="numeric"
                                value={carbs}
                                onChangeText={setCarbs}
                            />
                        </View>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Fats (g)</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: bgColor, borderColor, color: textColor }]}
                                placeholder="10"
                                placeholderTextColor={secondaryText}
                                keyboardType="numeric"
                                value={fats}
                                onChangeText={setFats}
                            />
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.saveButton, { backgroundColor: primaryColor }]}
                        onPress={handleSave}
                        disabled={saving || !name.trim()}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <ThemedText style={styles.saveButtonText}>Add Meal</ThemedText>
                        )}
                    </TouchableOpacity>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modal: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    mealTypeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 20,
    },
    mealTypePill: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    mealTypePillText: {
        fontSize: 12,
        fontWeight: '600',
    },
    input: {
        height: 44,
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 12,
        fontSize: 14,
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
    },
    inputGroup: {
        flex: 1,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4,
    },
    saveButton: {
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    saveButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
