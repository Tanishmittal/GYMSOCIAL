import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Exercise, FitnessTrackingService } from '@/services/fitness-tracking.service';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    useColorScheme,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ExerciseDetailModalProps {
    visible: boolean;
    onClose: () => void;
    exerciseName?: string | null;
    exerciseObj?: Exercise | null;
    onSelectExercise?: (exercise: Exercise) => void;
}

export function ExerciseDetailModal({
    visible,
    onClose,
    exerciseName,
    exerciseObj,
    onSelectExercise,
}: ExerciseDetailModalProps) {
    const insets = useSafeAreaInsets();
    const isDark = useColorScheme() === 'dark';
    const activeBtnTextColor = isDark ? '#000000' : '#FFFFFF';
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const [lookup, setLookup] = useState<{ name: string; exercise: Exercise | null } | null>(null);
    const exercise = exerciseObj || (lookup?.name === exerciseName ? lookup?.exercise : null);
    const loading = visible && !exerciseObj && Boolean(exerciseName) && lookup?.name !== exerciseName;

    useEffect(() => {
        if (!visible || exerciseObj || !exerciseName) return;
        let active = true;
        const cleanName = exerciseName.replace(/\s*\(\d+x[^)]+\)/gi, '').trim();
        FitnessTrackingService.getExerciseByName(cleanName).then(match => {
            if (!active) return;
            const fallback = {
                id: 'custom',
                name: cleanName,
                target_muscle: 'Full Body',
                equipment: 'Gym Equipment',
                category: 'Strength',
            };
            setLookup({ name: exerciseName, exercise: match ?? fallback });
        }).catch((error) => {
            if (!active) return;
            console.error('Failed to fetch exercise details:', error);
            setLookup({ name: exerciseName, exercise: null });
        });

        return () => { active = false; };
    }, [visible, exerciseName, exerciseObj]);

    const mediaUrl = exercise?.gif_url || exercise?.media_url;

    return (
        <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
            <View style={[styles.modalRoot, { backgroundColor: bgColor, paddingTop: insets.top }]}>
                {/* Header */}
                <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
                    <Pressable onPress={onClose} hitSlop={12}>
                        <ThemedText style={{ color: primaryColor, fontSize: 16, fontWeight: '700' }}>Done</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.modalHeaderTitle} numberOfLines={1}>
                        {exercise?.name || exerciseName || 'Exercise Details'}
                    </ThemedText>
                    <View style={{ width: 40 }} />
                </View>

                {loading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="large" color={primaryColor} />
                        <ThemedText style={{ color: secondaryText, marginTop: 12 }}>Loading exercise details...</ThemedText>
                    </View>
                ) : (
                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 16 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Animated GIF / 3D Video Banner */}
                        {mediaUrl ? (
                            <View style={[styles.mediaContainer, { borderColor, backgroundColor: '#F6F7F8' }]}>
                                <ExerciseMedia
                                    uri={mediaUrl}
                                    posterUri={exercise?.poster_url}
                                    style={styles.mediaImage}
                                    contentFit="cover"
                                />
                            </View>
                        ) : (
                            <View style={[styles.mediaPlaceholder, { backgroundColor: cardBg, borderColor }]}>
                                <IconSymbol name="dumbbell.fill" size={38} color={secondaryText} />
                                <ThemedText style={{ color: secondaryText, fontSize: 13, marginTop: 8 }}>
                                    No animated video available
                                </ThemedText>
                            </View>
                        )}

                        {/* Exercise Meta Chips */}
                        <View style={styles.metaRow}>
                            {exercise?.category && (
                                <View style={[styles.metaPill, { backgroundColor: primaryColor + '20', borderColor: primaryColor }]}>
                                    <ThemedText style={[styles.metaPillText, { color: primaryColor }]}>
                                        {exercise.category}
                                    </ThemedText>
                                </View>
                            )}
                            {exercise?.target_muscle && (
                                <View style={[styles.metaPill, { backgroundColor: '#00E67620', borderColor: '#00E676' }]}>
                                    <ThemedText style={[styles.metaPillText, { color: '#00E676' }]}>
                                        Target: {exercise.target_muscle}
                                    </ThemedText>
                                </View>
                            )}
                            {exercise?.equipment && (
                                <View style={[styles.metaPill, { backgroundColor: cardBg, borderColor }]}>
                                    <ThemedText style={[styles.metaPillText, { color: textColor }]}>
                                        {exercise.equipment}
                                    </ThemedText>
                                </View>
                            )}
                        </View>

                        {/* Primary & Secondary Muscles */}
                        {(exercise?.muscles_worked?.length || exercise?.secondary_muscles?.length) ? (
                            <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={styles.infoTitle}>Muscles Targeted</ThemedText>
                                {exercise.muscles_worked && exercise.muscles_worked.length > 0 && (
                                    <View style={{ marginTop: 6 }}>
                                        <ThemedText style={[styles.subLabel, { color: secondaryText }]}>Primary:</ThemedText>
                                        <ThemedText style={[styles.muscleText, { color: textColor }]}>
                                            {exercise.muscles_worked.join(', ')}
                                        </ThemedText>
                                    </View>
                                )}
                                {exercise.secondary_muscles && exercise.secondary_muscles.length > 0 && (
                                    <View style={{ marginTop: 6 }}>
                                        <ThemedText style={[styles.subLabel, { color: secondaryText }]}>Secondary:</ThemedText>
                                        <ThemedText style={[styles.muscleText, { color: textColor }]}>
                                            {exercise.secondary_muscles.join(', ')}
                                        </ThemedText>
                                    </View>
                                )}
                            </View>
                        ) : null}

                        {/* Step-by-Step Instructions */}
                        {exercise?.instructions && exercise.instructions.length > 0 ? (
                            <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={styles.infoTitle}>How to Perform</ThemedText>
                                <View style={{ gap: 10, marginTop: 8 }}>
                                    {exercise.instructions.map((step, index) => (
                                        <View key={index} style={styles.stepRow}>
                                            <View style={[styles.stepNumber, { backgroundColor: primaryColor }]}>
                                                <ThemedText style={styles.stepNumberText}>{index + 1}</ThemedText>
                                            </View>
                                            <ThemedText style={[styles.stepText, { color: textColor }]}>{step}</ThemedText>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        ) : null}

                        {/* Benefits & Common Mistakes */}
                        {(exercise as any)?.benefits && (exercise as any).benefits.length > 0 ? (
                            <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={styles.infoTitle}>Key Benefits</ThemedText>
                                <View style={{ gap: 6, marginTop: 8 }}>
                                    {(exercise as any).benefits.map((benefit: string, idx: number) => (
                                        <ThemedText key={idx} style={[styles.stepText, { color: textColor }]}>
                                            • {benefit}
                                        </ThemedText>
                                    ))}
                                </View>
                            </View>
                        ) : null}

                        {(exercise as any)?.common_mistakes && (exercise as any).common_mistakes.length > 0 ? (
                            <View style={[styles.infoCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={[styles.infoTitle, { color: '#FF5252' }]}>⚠️ Common Mistakes to Avoid</ThemedText>
                                <View style={{ gap: 6, marginTop: 8 }}>
                                    {(exercise as any).common_mistakes.map((mistake: string, idx: number) => (
                                        <ThemedText key={idx} style={[styles.stepText, { color: secondaryText }]}>
                                            • {mistake}
                                        </ThemedText>
                                    ))}
                                </View>
                            </View>
                        ) : null}

                        {onSelectExercise && exercise ? (
                            <Pressable
                                style={[styles.selectCtaBtn, { backgroundColor: primaryColor }]}
                                onPress={() => {
                                    onSelectExercise(exercise);
                                    onClose();
                                }}
                            >
                                <IconSymbol name="plus.circle.fill" size={18} color={activeBtnTextColor} />
                                <ThemedText style={[styles.selectCtaBtnText, { color: activeBtnTextColor }]}>
                                    Add to Workout / Routine
                                </ThemedText>
                            </Pressable>
                        ) : null}
                    </ScrollView>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalRoot: {
        flex: 1,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    modalHeaderTitle: {
        fontSize: 17,
        fontWeight: '700',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 10,
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    mediaContainer: {
        width: '100%',
        aspectRatio: 4 / 3,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        position: 'relative',
    },
    mediaImage: {
        width: '100%',
        height: '100%',
    },
    mediaPlaceholder: {
        height: 160,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gifBadgeOverlay: {
        position: 'absolute',
        bottom: 12,
        left: 12,
        backgroundColor: 'rgba(0,0,0,0.75)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    gifBadgeText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '700',
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    metaPill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    metaPillText: {
        fontSize: 12,
        fontWeight: '600',
    },
    infoCard: {
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
    },
    infoTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    subLabel: {
        fontSize: 11,
        textTransform: 'uppercase',
    },
    muscleText: {
        fontSize: 14,
        fontWeight: '600',
        marginTop: 2,
    },
    stepRow: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'flex-start',
    },
    stepNumber: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    stepNumberText: {
        color: '#FFF',
        fontSize: 11,
        fontWeight: '700',
    },
    stepText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 18,
    },
    selectCtaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 14,
        gap: 8,
        marginTop: 8,
    },
    selectCtaBtnText: {
        fontSize: 15,
        fontWeight: '800',
    },
});
