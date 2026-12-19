import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import { Exercise, FitnessTrackingService } from '@/services/fitness-tracking.service';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';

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
    const [catalog, setCatalog] = useState<Exercise[]>([]);
    const [exercise, setExercise] = useState('');
    const [start, setStart] = useState('');
    const [target, setTarget] = useState('');
    const query = exercise.trim().toLowerCase();
    React.useEffect(() => {
        if (visible && type === 'strength' && !catalog.length) {
            void FitnessTrackingService.getExercises().then(({ data }) => setCatalog(data));
        }
    }, [visible, type, catalog.length]);
    const matches = query ? catalog.filter(item => item.name.toLowerCase().includes(query)) : [];
    const linked = matches.find(item => item.name.toLowerCase() === query);
    const [unit, setUnit] = useState('kg');
    const [loading, setLoading] = useState(false);

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const border = useThemeColor({}, 'border');

    const resetForm = () => {
        setTitle('');
        setStart('');
        setTarget('');
        setExercise('');
        setType('strength');
        setUnit('kg');
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleCreate = async () => {
        if (!title.trim()) {
            Alert.alert('Missing Title', 'Please enter a title for your goal.');
            return;
        }
        const parsedTarget = Number(target);
        if (!target.trim() || !Number.isFinite(parsedTarget) || parsedTarget < 0) {
            Alert.alert('Invalid Target', 'Please enter a valid target number.');
            return;
        }
        if ((type === 'weight' || type === 'bodyfat') && !start.trim()) {
            Alert.alert('Missing Start Value', 'Please enter your current starting value.');
            return;
        }
        const parsedStart = start.trim() ? Number(start) : 0;
        if (!Number.isFinite(parsedStart) || parsedStart < 0) {
            Alert.alert('Invalid Start Value', 'Please enter a valid starting number.');
            return;
        }

        if (parsedStart === parsedTarget) {
            Alert.alert('Check target', 'Choose a target different from your starting value.');
            return;
        }
        if (type === 'strength' && exercise.trim() &&
            (parsedTarget < parsedStart || !['kg', 'lb', 'lbs'].includes(unit.trim().toLowerCase()))) {
            Alert.alert('Check linked goal', 'Auto-sync requires a higher target in kg or lbs. Clear the exercise name to track manually.');
            return;
        }
        setLoading(true);
        const goalData = {
            title: title.trim(),
            goal_type: type,
            exercise_id: type === 'strength' && linked && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(linked.id) ? linked.id : null,
            exercise_name: type === 'strength' ? (exercise.trim() || null) : null,
            start_value: parsedStart,
            target_value: parsedTarget,
            unit: unit.trim() || 'kg',
            current_value: parsedStart,
            is_completed: false
        };

        const { error } = await FitnessService.createGoal(userId, goalData);
        if (error) {
            Alert.alert('Error', error.message || 'Failed to create goal');
        } else {
            onCreated();
            handleClose();
        }
        setLoading(false);
    };

    const btnTextColor = isDark ? '#000000' : '#FFFFFF';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
            <Pressable style={styles.overlay} onPress={handleClose}>
                <Pressable style={[styles.content, { backgroundColor: cardBg, borderColor: border }]} onPress={(e) => e.stopPropagation()}>
                    <View style={styles.header}>
                        <ThemedText style={styles.title}>New Goal</ThemedText>
                        <TouchableOpacity onPress={handleClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <IconSymbol name="xmark" size={24} color={textColor} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                        <ThemedText style={styles.label}>Goal Type</ThemedText>
                        <View style={styles.typeGrid}>
                            {GOAL_TYPES.map((t) => (
                                <TouchableOpacity
                                    key={t.id}
                                    style={[
                                        styles.typeItem,
                                        { borderColor: border },
                                        type === t.id && { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', borderColor: primaryColor }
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

                        {type !== 'strength' && <ThemedText style={{ color: secondaryColor }}>Update progress manually in Goals.</ThemedText>}
                        {type === 'strength' && (
                            <>
                                <ThemedText style={styles.label}>Link exercise for auto-sync, or leave blank for manual updates</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor: border }]}
                                    value={exercise}
                                    onChangeText={setExercise}
                                    placeholder="Search exercises or enter a custom name"
                                    placeholderTextColor={secondaryColor}
                                />
                                {!linked && matches.slice(0, 5).map(item => (
                                    <Pressable key={item.id} onPress={() => setExercise(item.name)} style={{ paddingVertical: 12 }}>
                                        <ThemedText type="link">{item.name}</ThemedText>
                                    </Pressable>
                                ))}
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
                            disabled={loading || !title.trim() || !target.trim()}
                            activeOpacity={0.8}
                        >
                            {loading ? (
                                <ActivityIndicator color={btnTextColor} />
                            ) : (
                                <ThemedText style={[styles.saveButtonText, { color: btnTextColor }]}>Create Goal</ThemedText>
                            )}
                        </TouchableOpacity>
                    </ScrollView>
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
        maxHeight: '85%',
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
        height: 56,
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
        fontSize: 16,
        fontWeight: 'bold',
    }
});
