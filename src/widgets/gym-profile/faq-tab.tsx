import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface FaqTabProps {
    gymId: string;
    isOwner: boolean;
    initialFaqs: any[];
}

export function FaqTab({ gymId, isOwner, initialFaqs }: FaqTabProps) {
    const [faqs, setFaqs] = useState<any[]>(initialFaqs || []);
    const [faqForm, setFaqForm] = useState({ id: null as string | null, question: '', answer: '' });
    const [showFaqForm, setShowFaqForm] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#F04438';

    const saveFaq = async () => {
        if (!faqForm.question || !faqForm.answer) return;
        let next = faqs;
        if (faqForm.id) {
            next = faqs.map(f => f.id === faqForm.id ? { ...f, question: faqForm.question, answer: faqForm.answer } : f);
        } else {
            next = [...faqs, { id: `f-${Date.now()}`, question: faqForm.question, answer: faqForm.answer }];
        }
        const { error } = await GymService.updateConfig(gymId, { faqs: next });
        if (!error) setFaqs(next);
        setShowFaqForm(false);
        setFaqForm({ id: null, question: '', answer: '' });
    };

    const deleteFaq = async (id: string) => {
        const next = faqs.filter(f => f.id !== id);
        const { error } = await GymService.updateConfig(gymId, { faqs: next });
        if (!error) setFaqs(next);
    };

    return (
        <View style={styles.tabContent}>
            {isOwner && (
                <View style={{ marginBottom: 16 }}>
                    <TouchableOpacity onPress={() => { setFaqForm({ id: null, question: '', answer: '' }); setShowFaqForm(true); }}>
                        <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Add FAQ</ThemedText>
                    </TouchableOpacity>
                </View>
            )}
            {faqs.length > 0 ? (
                faqs.map((faq: any, i: number) => (
                    <View key={faq.id || i} style={[styles.faqCard, { backgroundColor: cardBg, borderColor: border }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.faqQuestion}>{faq.question}</ThemedText>
                                <ThemedText style={[styles.faqAnswer, { color: secondaryText }]}>{faq.answer}</ThemedText>
                            </View>
                            {isOwner && (
                                <View style={{ flexDirection: 'row', gap: 12, marginLeft: 8 }}>
                                    <TouchableOpacity onPress={() => { setFaqForm({ id: faq.id, question: faq.question || '', answer: faq.answer || '' }); setShowFaqForm(true); }}>
                                        <IconSymbol name="pencil" size={16} color={primaryColor} />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => deleteFaq(faq.id)}>
                                        <IconSymbol name="trash" size={16} color={errorColor} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </View>
                ))
            ) : (
                <ThemedText style={{ color: secondaryText }}>No FAQs available.</ThemedText>
            )}
            {isOwner && showFaqForm && (
                <View style={[styles.miniForm, { backgroundColor: cardBg, borderColor: border }]}>
                    <ThemedText style={styles.miniFormTitle}>{faqForm.id ? 'Edit FAQ' : 'Add FAQ'}</ThemedText>
                    <TextInput
                        style={[styles.miniInput, { color: textColor, borderColor: border }]}
                        placeholder="Question"
                        placeholderTextColor={secondaryText}
                        value={faqForm.question}
                        onChangeText={t => setFaqForm(prev => ({ ...prev, question: t }))}
                    />
                    <TextInput
                        style={[styles.miniInput, { color: textColor, borderColor: border, minHeight: 70, textAlignVertical: 'top' }]}
                        placeholder="Answer"
                        placeholderTextColor={secondaryText}
                        multiline
                        value={faqForm.answer}
                        onChangeText={t => setFaqForm(prev => ({ ...prev, answer: t }))}
                    />
                    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                        <TouchableOpacity onPress={() => setShowFaqForm(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                        <TouchableOpacity onPress={saveFaq}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText></TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingTop: 24,
        minHeight: 250,
        marginHorizontal: 12,
    },
    faqCard: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginBottom: 12,
    },
    faqQuestion: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
    faqAnswer: { fontSize: 13, lineHeight: 20, color: '#667085' },
    miniForm: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginTop: 12,
        gap: 10,
    },
    miniFormTitle: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },
    miniInput: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
    },
});
