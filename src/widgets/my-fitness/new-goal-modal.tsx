import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface NewGoalModalProps {
    visible: boolean;
    onClose: () => void;
    userId: string;
    onCreated: () => void;
}

const GOAL_TYPES: { id: string; label: string; icon: IconSymbolName }[] = [
    { id: 'strength', label: 'Strength', icon: 'barbell.fill' },
    { id: 'weight', label: 'Weight', icon: 'scalemass.fill' },
    { id: 'bodyfat', label: 'Body Fat', icon: 'figure.arms.open' },
    { id: 'consistency', label: 'Consistency', icon: 'calendar' },
];

export function NewGoalModal({ visible, userId, onClose, onCreated }: NewGoalModalProps) {
    const [title, setTitle] = useState('');
    const [type, setType] = useState('strength');
    const [exercise, setExercise] = useState('');
    const [start, setStart] = useState('');
    const [target, setTarget] = useState('');
    const [unit, setUnit] = useState('kg');
    const [loading, setLoading] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const border = useThemeColor({}, 'border');

    const handleCreate = async () => {
        if (!title || !target) return;
        setLoading(true);

        const goalData = {
            title,
            goal_type: type,
            exercise_name: type === 'strength' ? exercise : null,
            start_value: parseFloat(start) || 0,
            target_value: parseFloat(target),
            unit,
            current_value: parseFloat(start) || 0,
            is_completed: false
        };

        const { error } = await FitnessService.createGoal(userId, goalData);
        if (!error) {
            onCreated();
            onClose();
            // Reset form
            setTitle('');
            setStart('');
            setTarget('');
            setExercise('');
        }
        setLoading(false);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.content, { backgroundColor: cardBg }]}>
                    <View style={styles.header}>
                        <ThemedText style={styles.title}>New Goal</ThemedText>
                        <TouchableOpacity onPress={onClose}>
                            <IconSymbol name="xmark" size={24} color={textColor} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <ThemedText style={styles.label}>Goal Type</ThemedText>
                        <View style={styles.typeGrid}>
                            {GOAL_TYPES.map((t) => (
                                <TouchableOpacity
                                    key={t.id}
                                    style={[
                                        styles.typeItem,
                                        { borderColor: border },
                                        type === t.id && { backgroundColor: primaryColor + '15', borderColor: primaryColor }
                                    ]}
                                    onPress={() => {
                                        setType(t.id);
                                        if (t.id === 'weight') setUnit('kg');
                                        if (t.id === 'strength') setUnit('kg');
                                        if (t.id === 'bodyfat') setUnit('%');
                                        if (t.id === 'consistency') setUnit('days');
                                    }}
                                >
                                    <IconSymbol
                                        name={t.icon}
                                        size={20}
                                        color={type === t.id ? primaryColor : secondaryColor}
                                    />
                                    <ThemedText style={[styles.typeLabel, { color: type === t.id ? primaryColor : textColor }]}>
                                        {t.label}
                                    </ThemedText>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <ThemedText style={styles.label}>Goal Title</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor: border }]}
                            value={title}
                            onChangeText={setTitle}
                            placeholder="e.g. Bench Press 100kg"
                            placeholderTextColor={secondaryColor}
                        />

                        {type === 'strength' && (
                            <>
                                <ThemedText style={styles.label}>Link to Exercise (Auto-sync)</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor: border }]}
                                    value={exercise}
                                    onChangeText={setExercise}
                                    placeholder="Exact exercise name (e.g. Bench Press)"
                                    placeholderTextColor={secondaryColor}
                                />
                            </>
                        )}

                        <View style={styles.row}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.label}>Start</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor: border }]}
                                    value={start}
                                    onChangeText={setStart}
                                    keyboardType="numeric"
                                    placeholder="0"
                                    placeholderTextColor={secondaryColor}
                                />
                            </View>
                            <View style={{ width: 20 }} />
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.label}>Target</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor: border }]}
                                    value={target}
                                    onChangeText={setTarget}
                                    keyboardType="numeric"
                                    placeholder="100"
                                    placeholderTextColor={secondaryColor}
                                />
                            </View>
                        </View>

                        <ThemedText style={styles.label}>Unit</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor: border }]}
                            value={unit}
                            onChangeText={setUnit}
                            placeholder="kg, lbs, %, days..."
                            placeholderTextColor={secondaryColor}
                        />

                        <TouchableOpacity
                            style={[styles.saveButton, { backgroundColor: primaryColor }]}
                            onPress={handleCreate}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#FFF" />
                            ) : (
                                <ThemedText style={styles.saveButtonText}>Create Goal</ThemedText>
                            )}
                        </TouchableOpacity>
                    </ScrollView>
                </Pressable>
            </Pressable>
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
        padding: 24,
        maxHeight: '80%',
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
    label: {
        fontSize: 14,
        fontWeight: '700',
        marginTop: 16,
        marginBottom: 8,
        opacity: 0.8,
    },
    typeGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    typeItem: {
        flex: 1,
        minWidth: '45%',
        height: 60,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    typeLabel: {
        fontSize: 14,
        fontWeight: '700',
    },
    input: {
        height: 48,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        fontSize: 16,
    },
    row: {
        flexDirection: 'row',
    },
    saveButton: {
        height: 56,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 32,
        marginBottom: 20,
    },
    saveButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    }
});
