import { NUTRITION_DEFAULTS } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { MealLog, NutritionService } from '@/services/nutrition.service';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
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

    // AI estimate state
    const [aiPrompt, setAiPrompt] = useState('');
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [photoBase64, setPhotoBase64] = useState<string | null>(null);
    const [photoMimeType, setPhotoMimeType] = useState<string>('image/jpeg');
    const [analyzing, setAnalyzing] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [aiSummary, setAiSummary] = useState<string | null>(null);

    // Recent meals (1-tap re-log)
    const [recentMeals, setRecentMeals] = useState<MealLog[]>([]);
    const [saving, setSaving] = useState(false);

    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            setMealType(defaultMealType || 'Breakfast');
            setAiError(null);
            setAiSummary(null);
        }
    }

    useEffect(() => {
        if (!visible || !user?.id) return;
        let cancelled = false;
        void NutritionService.getRecentMeals(user.id, 8).then(({ data }) => {
            if (!cancelled) setRecentMeals(data);
        });
        return () => {
            cancelled = true;
        };
    }, [visible, user?.id]);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');

    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';
    const subtleBg = isDark ? '#1C1C1E' : '#F2F4F7';
    const inputBg = isDark ? '#1C1C1E' : '#F9FAFB';

    const resetForm = () => {
        setName('');
        setCalories('');
        setProtein('');
        setCarbs('');
        setFats('');
        setAiPrompt('');
        setPhotoUri(null);
        setPhotoBase64(null);
        setAiError(null);
        setAiSummary(null);
    };

    const applyMealPreset = (meal: MealLog) => {
        setName(meal.name);
        setCalories(String(meal.calories || 0));
        setProtein(String(meal.protein || 0));
        setCarbs(String(meal.carbs || 0));
        setFats(String(meal.fats || 0));
        setAiError(null);
        setAiSummary(`Filled from recent meal "${meal.name}" — review & save.`);
    };

    const runAiEstimate = async (override?: { imageBase64?: string; mimeType?: string }) => {
        const base64 = override?.imageBase64 ?? photoBase64 ?? undefined;
        const mimeType = override?.mimeType ?? photoMimeType;
        const description = aiPrompt.trim() || undefined;

        if (!base64 && !description) {
            setAiError('Scan a photo or describe your meal first.');
            return;
        }

        setAnalyzing(true);
        setAiError(null);
        setAiSummary(null);

        const { data, error } = await NutritionService.analyzeMeal({
            description,
            imageBase64: base64,
            mimeType,
        });

        setAnalyzing(false);

        if (error || !data) {
            setAiError(error || 'Could not estimate meal right now.');
            return;
        }

        setName(data.name);
        setCalories(String(data.calories));
        setProtein(String(data.protein));
        setCarbs(String(data.carbs));
        setFats(String(data.fats));

        const itemsText = data.items && data.items.length > 0 ? `Detected: ${data.items.join(', ')}. ` : '';
        setAiSummary(`${itemsText}Review or tweak the values below, then save.`);
    };

    const pickMealPhoto = async (source: 'camera' | 'library') => {
        try {
            const permission = source === 'camera'
                ? await ImagePicker.requestCameraPermissionsAsync()
                : await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                Alert.alert(
                    'Permission needed',
                    source === 'camera'
                        ? 'Allow camera access to scan your meal.'
                        : 'Allow photo library access to pick a meal photo.',
                );
                return;
            }

            const result = source === 'camera'
                ? await ImagePicker.launchCameraAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    quality: 0.45,
                    base64: true,
                })
                : await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    quality: 0.45,
                    base64: true,
                });

            if (result.canceled || !result.assets?.[0]) return;

            const asset = result.assets[0];
            const mime = asset.mimeType || 'image/jpeg';
            setPhotoUri(asset.uri);
            setPhotoBase64(asset.base64 ?? null);
            setPhotoMimeType(mime);
            setAiError(null);

            if (asset.base64) {
                await runAiEstimate({ imageBase64: asset.base64, mimeType: mime });
            } else {
                setAiError('Could not read photo data. Try another photo or describe your meal.');
            }
        } catch {
            setAiError('Could not open photo picker. Try describing your meal instead.');
        }
    };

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
                calories: parseInt(calories, 10) || 0,
                protein: parseFloat(protein) || 0,
                carbs: parseFloat(carbs) || 0,
                fats: parseFloat(fats) || 0,
                meal_type: mealType,
            });

            if (error) throw error;
            resetForm();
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
                                Scan a photo, describe with AI, or enter manually
                            </ThemedText>
                        </View>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeBtn}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            accessibilityRole="button"
                            accessibilityLabel="Close log meal modal"
                        >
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
                                                backgroundColor: isSelected ? primaryColor : subtleBg,
                                            },
                                        ]}
                                        onPress={() => setMealType(type)}
                                    >
                                        <ThemedText style={[
                                            styles.mealTypePillText,
                                            { color: isSelected ? activeBtnTextColor : secondaryText },
                                        ]}>
                                            {type}
                                        </ThemedText>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* AI Quick Estimate Card */}
                        <View style={[styles.aiCard, { backgroundColor: inputBg, borderColor }]}>
                            <View style={styles.aiHeaderRow}>
                                <View style={styles.aiTitleRow}>
                                    <IconSymbol name="sparkles" size={14} color={primaryColor} />
                                    <ThemedText style={styles.aiTitle}>AI MEAL ESTIMATE</ThemedText>
                                </View>
                                <View style={styles.aiPhotoActions}>
                                    <TouchableOpacity
                                        style={[styles.aiActionBtn, { backgroundColor: subtleBg, borderColor }]}
                                        onPress={() => void pickMealPhoto('camera')}
                                        disabled={analyzing}
                                        activeOpacity={0.75}
                                        accessibilityRole="button"
                                        accessibilityLabel="Scan meal photo with camera"
                                    >
                                        <IconSymbol name="camera.fill" size={14} color={primaryColor} />
                                        <ThemedText style={styles.aiActionText}>Scan</ThemedText>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.aiActionBtn, { backgroundColor: subtleBg, borderColor }]}
                                        onPress={() => void pickMealPhoto('library')}
                                        disabled={analyzing}
                                        activeOpacity={0.75}
                                        accessibilityRole="button"
                                        accessibilityLabel="Pick meal photo from gallery"
                                    >
                                        <IconSymbol name="photo" size={14} color={primaryColor} />
                                        <ThemedText style={styles.aiActionText}>Photo</ThemedText>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {photoUri && (
                                <View style={styles.previewRow}>
                                    <Image source={{ uri: photoUri }} style={styles.previewThumb} />
                                    <View style={{ flex: 1, gap: 4 }}>
                                        <ThemedText style={{ fontSize: 12, fontWeight: '700' }}>
                                            Photo attached
                                        </ThemedText>
                                        <ThemedText style={{ fontSize: 11, color: secondaryText }}>
                                            Add a quick note below if needed and tap Estimate.
                                        </ThemedText>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => { setPhotoUri(null); setPhotoBase64(null); }}
                                        style={styles.removePhotoBtn}
                                        accessibilityRole="button"
                                        accessibilityLabel="Remove attached photo"
                                    >
                                        <IconSymbol name="xmark.circle.fill" size={18} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>
                            )}

                            <View style={styles.aiInputRow}>
                                <TextInput
                                    style={[styles.aiTextInput, { backgroundColor: cardColor, borderColor, color: textColor }]}
                                    placeholder="e.g., 2 roti, 1 bowl dal, 100g paneer"
                                    placeholderTextColor={secondaryText}
                                    value={aiPrompt}
                                    onChangeText={setAiPrompt}
                                    editable={!analyzing}
                                    returnKeyType="done"
                                    onSubmitEditing={() => void runAiEstimate()}
                                />
                                <TouchableOpacity
                                    style={[
                                        styles.estimateBtn,
                                        {
                                            backgroundColor: primaryColor,
                                            opacity: analyzing || (!aiPrompt.trim() && !photoBase64) ? 0.55 : 1,
                                        },
                                    ]}
                                    onPress={() => void runAiEstimate()}
                                    disabled={analyzing || (!aiPrompt.trim() && !photoBase64)}
                                    activeOpacity={0.8}
                                    accessibilityRole="button"
                                    accessibilityLabel="Estimate meal calories and macros with AI"
                                >
                                    {analyzing ? (
                                        <ActivityIndicator size="small" color={activeBtnTextColor} />
                                    ) : (
                                        <ThemedText style={[styles.estimateBtnText, { color: activeBtnTextColor }]}>
                                            Estimate
                                        </ThemedText>
                                    )}
                                </TouchableOpacity>
                            </View>

                            {aiError && (
                                <ThemedText style={styles.aiErrorText}>{aiError}</ThemedText>
                            )}
                            {aiSummary && !aiError && (
                                <ThemedText style={[styles.aiSummaryText, { color: primaryColor }]}>{aiSummary}</ThemedText>
                            )}
                        </View>

                        {/* Recent Meals (1-tap auto-fill) */}
                        {recentMeals.length > 0 && (
                            <View style={styles.recentSection}>
                                <ThemedText style={styles.label}>RECENT MEALS</ThemedText>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
                                    {recentMeals.map((meal) => (
                                        <TouchableOpacity
                                            key={meal.id}
                                            style={[styles.recentChip, { backgroundColor: subtleBg, borderColor }]}
                                            onPress={() => applyMealPreset(meal)}
                                            activeOpacity={0.75}
                                        >
                                            <ThemedText style={styles.recentChipName} numberOfLines={1}>
                                                {meal.name}
                                            </ThemedText>
                                            <ThemedText style={[styles.recentChipMeta, { color: secondaryText }]}>
                                                {meal.calories} kcal · {meal.protein}g P
                                            </ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {/* Food Name */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>FOOD NAME *</ThemedText>
                            <TextInput
                                style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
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
                                    style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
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
                                    style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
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
                                    style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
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
                                    style={[styles.input, { backgroundColor: inputBg, borderColor, color: textColor }]}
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
                        style={[styles.saveButton, { backgroundColor: primaryColor, opacity: saving || !name.trim() ? 0.6 : 1 }]}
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
        maxHeight: '90%',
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
    closeBtn: {
        minWidth: 36,
        minHeight: 36,
        alignItems: 'center',
        justifyContent: 'center',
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
    aiCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 12,
        gap: 10,
    },
    aiHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    aiTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    aiTitle: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.7,
    },
    aiPhotoActions: {
        flexDirection: 'row',
        gap: 6,
    },
    aiActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        minHeight: 36,
        borderRadius: 10,
        borderWidth: 1,
    },
    aiActionText: {
        fontSize: 12,
        fontWeight: '700',
    },
    previewRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    previewThumb: {
        width: 48,
        height: 48,
        borderRadius: 10,
    },
    removePhotoBtn: {
        minWidth: 36,
        minHeight: 36,
        alignItems: 'center',
        justifyContent: 'center',
    },
    aiInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    aiTextInput: {
        flex: 1,
        height: 44,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        fontSize: 13,
        fontWeight: '600',
    },
    estimateBtn: {
        height: 44,
        minWidth: 84,
        paddingHorizontal: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    estimateBtnText: {
        fontSize: 13,
        fontWeight: '800',
    },
    aiErrorText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#F04438',
    },
    aiSummaryText: {
        fontSize: 12,
        fontWeight: '600',
    },
    recentSection: {
        gap: 6,
    },
    recentRow: {
        gap: 8,
    },
    recentChip: {
        maxWidth: 170,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 2,
    },
    recentChipName: {
        fontSize: 12,
        fontWeight: '700',
    },
    recentChipMeta: {
        fontSize: 11,
        fontWeight: '600',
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
        opacity: 0.6,
        letterSpacing: 0.5,
    },
    saveButton: {
        height: 52,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: '900',
    },
});
