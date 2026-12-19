import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';

interface GoalUpdateModalProps {
    visible: boolean;
    onClose: () => void;
    goal: any;
    onUpdate: () => void;
}

export function GoalUpdateModal({ visible, goal, onClose, onUpdate }: GoalUpdateModalProps) {
    const [value, setValue] = useState('');
    const [loading, setLoading] = useState(false);
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const border = useThemeColor({}, 'border');

    // Keep state in sync whenever goal or visibility changes
    const [previousGoal, setPreviousGoal] = useState<{ goal?: typeof goal; visible: boolean }>({ visible: false });
    if (previousGoal.goal !== goal || previousGoal.visible !== visible) {
        setPreviousGoal({ goal, visible });
        if (goal) {
            setValue(goal.current_value !== undefined && goal.current_value !== null ? goal.current_value.toString() : '');
        }
    }

    const handleUpdate = async () => {
        if (!goal) return;
        const numValue = Number(value);
        if (!value.trim() || !Number.isFinite(numValue) || numValue < 0) {
            Alert.alert('Invalid Input', 'Please enter a valid numeric value.');
            return;
        }

        setLoading(true);
        const { error } = await FitnessService.updateGoalProgress(goal.id, numValue);
        if (error) {
            Alert.alert('Error', error.message || 'Failed to update goal progress');
        } else {
            onUpdate();
            onClose();
        }
        setLoading(false);
    };

    if (!goal) return null;

    const btnTextColor = isDark ? '#000000' : '#FFFFFF';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.content, { backgroundColor: cardBg, borderColor: border }]} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.header}>
                        <ThemedText style={styles.title}>Update Progress</ThemedText>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <IconSymbol name="xmark" size={24} color={textColor} />
                        </TouchableOpacity>
                    </View>

                    <ThemedText style={[styles.goalTitle, { color: secondaryColor }]}>{goal.title}</ThemedText>

                    <View style={styles.inputContainer}>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor: border }]}
                            value={value}
                            onChangeText={setValue}
                            keyboardType="numeric"
                            placeholder="Current Value"
                            placeholderTextColor={secondaryColor}
                            autoFocus
                        />
                        <ThemedText style={styles.unit}>{goal.unit}</ThemedText>
                    </View>

                    <ThemedText style={[styles.hint, { color: secondaryColor }]}>
                        Target: {goal.target_value} {goal.unit}
                    </ThemedText>

                    <TouchableOpacity
                        style={[styles.saveButton, { backgroundColor: primaryColor }]}
                        onPress={handleUpdate}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color={btnTextColor} />
                        ) : (
                            <ThemedText style={[styles.saveButtonText, { color: btnTextColor }]}>Update Goal</ThemedText>
                        )}
                    </TouchableOpacity>
                </Pressable>
            </Pressable>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    content: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderTopWidth: 1,
        padding: 24,
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: '900',
    },
    goalTitle: {
        fontSize: 14,
        fontWeight: '700',
        marginBottom: 20,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    input: {
        flex: 1,
        fontSize: 32,
        fontWeight: '900',
        paddingVertical: 10,
        borderBottomWidth: 2,
    },
    unit: {
        fontSize: 24,
        fontWeight: '700',
        marginLeft: 10,
        opacity: 0.6,
    },
    hint: {
        fontSize: 12,
        marginBottom: 30,
    },
    saveButton: {
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
    }
});
