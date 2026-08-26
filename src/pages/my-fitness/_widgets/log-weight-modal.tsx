import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

interface LogWeightModalProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    currentWeightKg?: number;
    onSaved?: () => void;
}

export function LogWeightModal({
    visible,
    onClose,
    userId,
    currentWeightKg,
    onSaved,
}: LogWeightModalProps) {
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const [weight, setWeight] = useState(currentWeightKg ? String(currentWeightKg) : '');
    const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (!userId) return;
        const val = parseFloat(weight);
        if (isNaN(val) || val <= 0) {
            Alert.alert("Invalid Weight", "Please enter a valid weight.");
            return;
        }

        setSaving(true);
        try {
            const weightKg = unit === 'lbs' ? Math.round(val * 0.453592 * 10) / 10 : val;
            const { error } = await FitnessService.addBodyWeightLog(userId, weightKg);
            if (error) throw error;

            onClose();
            if (onSaved) onSaved();
        } catch (e: any) {
            Alert.alert("Error", e.message || "Failed to log body weight.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.backdrop}
            >
                <Pressable style={{ flex: 1 }} onPress={onClose} />
                <View style={[styles.sheetContent, { backgroundColor: cardColor, borderColor }]}>
                    <View style={styles.handleBar} />
                    <View style={styles.sheetHeader}>
                        <View>
                            <ThemedText style={styles.sheetTitle}>Log Body Weight</ThemedText>
                            <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>
                                Track your weigh-in progress over time
                            </ThemedText>
                        </View>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <IconSymbol name="xmark" size={20} color={secondaryText} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.formGroup}>
                        <View style={styles.inputRow}>
                            <TextInput
                                style={[
                                    styles.weightInput,
                                    { backgroundColor: isDark ? '#1C1C1E' : '#F9FAFB', borderColor, color: textColor },
                                ]}
                                placeholder="e.g. 75.5"
                                placeholderTextColor={secondaryText}
                                keyboardType="numeric"
                                value={weight}
                                onChangeText={setWeight}
                                autoFocus
                            />
                            <TouchableOpacity
                                style={[
                                    styles.unitToggle,
                                    { backgroundColor: primaryColor + '20', borderColor: primaryColor },
                                ]}
                                onPress={() => setUnit((prev) => (prev === 'kg' ? 'lbs' : 'kg'))}
                            >
                                <ThemedText style={[styles.unitText, { color: primaryColor }]}>
                                    {unit.toUpperCase()}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.saveBtn, { backgroundColor: primaryColor }]}
                        onPress={handleSave}
                        disabled={saving}
                    >
                        {saving ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <ThemedText style={styles.saveBtnText}>Save Weigh-in</ThemedText>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    sheetContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        padding: 20,
        paddingBottom: 40,
    },
    handleBar: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(150,150,150,0.3)',
        alignSelf: 'center',
        marginBottom: 16,
    },
    sheetHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    closeBtn: {
        padding: 4,
    },
    formGroup: {
        marginBottom: 20,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    weightInput: {
        flex: 1,
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 16,
        fontSize: 18,
        fontWeight: '600',
    },
    unitToggle: {
        height: 48,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    unitText: {
        fontSize: 14,
        fontWeight: '800',
    },
    saveBtn: {
        height: 48,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
});
