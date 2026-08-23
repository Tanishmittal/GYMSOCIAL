import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
    LayoutAnimation,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface FaqTabProps {
    gymId: string;
    isOwner: boolean;
    initialFaqs: any[];
}

export function FaqTab({ gymId, isOwner, initialFaqs }: FaqTabProps) {
    const [faqs, setFaqs] = useState<any[]>(initialFaqs || []);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [faqForm, setFaqForm] = useState({ id: null as string | null, question: '', answer: '' });
    const [showFaqForm, setShowFaqForm] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#FF453A';

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => {});
        }
    };

    const toggleExpand = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(prev => (prev === id ? null : id));
    };

    const saveFaq = async () => {
        if (!faqForm.question.trim() || !faqForm.answer.trim()) return;
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        let next = faqs;
        if (faqForm.id) {
            next = faqs.map(f =>
                f.id === faqForm.id
                    ? { ...f, question: faqForm.question.trim(), answer: faqForm.answer.trim() }
                    : f
            );
        } else {
            next = [
                ...faqs,
                { id: `f-${Date.now()}`, question: faqForm.question.trim(), answer: faqForm.answer.trim() },
            ];
        }
        const { error } = await GymService.updateConfig(gymId, { faqs: next });
        if (!error) setFaqs(next);
        setShowFaqForm(false);
        setFaqForm({ id: null, question: '', answer: '' });
    };

    const deleteFaq = async (id: string) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
        const next = faqs.filter(f => f.id !== id);
        const { error } = await GymService.updateConfig(gymId, { faqs: next });
        if (!error) setFaqs(next);
    };

    return (
        <View style={styles.tabContent}>
            <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor: border }]}>
                <View style={styles.headerRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="questionmark.circle.fill" size={16} color={primaryColor} />
                        <ThemedText style={styles.categoryTitle}>
                            Frequently Asked Questions ({faqs.length})
                        </ThemedText>
                    </View>
                    {isOwner && (
                        <TouchableOpacity
                            onPress={() => {
                                setFaqForm({ id: null, question: '', answer: '' });
                                setShowFaqForm(true);
                            }}
                            style={[styles.actionPill, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                        >
                            <IconSymbol name="plus" size={12} color={primaryColor} />
                            <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                                Add FAQ
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                </View>

                {faqs.length > 0 ? (
                    <View style={{ gap: 10 }}>
                        {faqs.map((faq: any, i: number) => {
                            const id = faq.id || String(i);
                            const isExpanded = expandedId === id;
                            return (
                                <View
                                    key={id}
                                    style={[
                                        styles.faqCard,
                                        {
                                            backgroundColor: 'rgba(255,255,255,0.03)',
                                            borderColor: border,
                                        },
                                    ]}
                                >
                                    <Pressable
                                        onPress={() => toggleExpand(id)}
                                        style={styles.faqHeader}
                                    >
                                        <ThemedText style={styles.faqQuestion}>
                                            {faq.question}
                                        </ThemedText>
                                        <IconSymbol
                                            name={isExpanded ? 'chevron.up' : 'chevron.down'}
                                            size={14}
                                            color={secondaryText}
                                        />
                                    </Pressable>

                                    {isExpanded && (
                                        <View style={styles.faqBody}>
                                            <ThemedText style={[styles.faqAnswer, { color: secondaryText }]}>
                                                {faq.answer}
                                            </ThemedText>
                                            {isOwner && (
                                                <View style={styles.faqActions}>
                                                    <TouchableOpacity
                                                        onPress={() => {
                                                            setFaqForm({
                                                                id: faq.id,
                                                                question: faq.question || '',
                                                                answer: faq.answer || '',
                                                            });
                                                            setShowFaqForm(true);
                                                        }}
                                                        style={styles.iconActionButton}
                                                    >
                                                        <IconSymbol name="pencil" size={14} color={primaryColor} />
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => deleteFaq(faq.id)}
                                                        style={styles.iconActionButton}
                                                    >
                                                        <IconSymbol name="trash" size={14} color={errorColor} />
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                ) : (
                    <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                        No questions published yet.
                    </ThemedText>
                )}
            </View>

            {/* FAQ Modal Form */}
            {isOwner && showFaqForm && (
                <Modal visible={showFaqForm} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowFaqForm(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
                            <ThemedText style={styles.modalTitle}>
                                {faqForm.id ? 'Edit Question' : 'Add FAQ Question'}
                            </ThemedText>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>Question</ThemedText>
                                <TextInput
                                    style={[styles.modalInput, { color: textColor, borderColor: border }]}
                                    placeholder="e.g. What are your peak hours?"
                                    placeholderTextColor={secondaryText}
                                    value={faqForm.question}
                                    onChangeText={t => setFaqForm(prev => ({ ...prev, question: t }))}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.inputLabel}>Answer</ThemedText>
                                <TextInput
                                    style={[
                                        styles.modalInput,
                                        {
                                            color: textColor,
                                            borderColor: border,
                                            minHeight: 80,
                                            textAlignVertical: 'top',
                                        },
                                    ]}
                                    placeholder="Explain in detail..."
                                    placeholderTextColor={secondaryText}
                                    multiline
                                    value={faqForm.answer}
                                    onChangeText={t => setFaqForm(prev => ({ ...prev, answer: t }))}
                                />
                            </View>

                            <View style={styles.modalActions}>
                                <TouchableOpacity
                                    onPress={() => setShowFaqForm(false)}
                                    style={[styles.modalCancelButton, { borderColor: border }]}
                                >
                                    <ThemedText style={{ color: secondaryText, fontWeight: '600' }}>
                                        Cancel
                                    </ThemedText>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={saveFaq}
                                    style={[styles.modalSaveButton, { backgroundColor: primaryColor }]}
                                >
                                    <ThemedText style={[styles.modalSaveButtonText, { color: backgroundColor }]}>
                                        Save FAQ
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>
                        </Pressable>
                    </Pressable>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingTop: 12,
        minHeight: 250,
    },
    sectionCard: {
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
        gap: 14,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    titleWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    categoryTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    actionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    actionPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    faqCard: {
        borderRadius: 14,
        borderWidth: 1,
        overflow: 'hidden',
    },
    faqHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 14,
    },
    faqQuestion: {
        fontSize: 14,
        fontWeight: '700',
        flex: 1,
        marginRight: 8,
    },
    faqBody: {
        paddingHorizontal: 14,
        paddingBottom: 14,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.04)',
        paddingTop: 10,
        gap: 10,
    },
    faqAnswer: {
        fontSize: 13,
        lineHeight: 20,
    },
    faqActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
        marginTop: 4,
    },
    iconActionButton: {
        width: 30,
        height: 30,
        borderRadius: 8,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyNote: {
        fontSize: 13,
        fontStyle: 'italic',
        marginTop: 2,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 400,
        borderRadius: 20,
        borderWidth: 1,
        padding: 20,
        gap: 14,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 4,
    },
    inputGroup: {
        gap: 6,
    },
    inputLabel: {
        fontSize: 12,
        fontWeight: '700',
    },
    modalInput: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 10,
        marginTop: 8,
    },
    modalCancelButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
    },
    modalSaveButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
    },
    modalSaveButtonText: {
        fontSize: 14,
        fontWeight: '800',
    },
});
