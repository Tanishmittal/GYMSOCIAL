import React, { useState } from 'react';
import { StyleSheet, View, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface FAQItem {
    id: string;
    question: string;
    answer: string;
}

interface FAQSectionProps {
    faqs: FAQItem[];
}

export function FAQSection({ faqs }: FAQSectionProps) {
    const cardBg = useThemeColor({}, 'card');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const toggleExpand = (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedId(expandedId === id ? null : id);
    };

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>FAQ</ThemedText>
            <View style={styles.list}>
                {faqs.map((faq) => {
                    const isExpanded = expandedId === faq.id;
                    return (
                        <View key={faq.id} style={[styles.card, { backgroundColor: cardBg }]}>
                            <TouchableOpacity
                                onPress={() => toggleExpand(faq.id)}
                                style={styles.questionRow}
                                activeOpacity={0.7}
                            >
                                <ThemedText style={styles.question}>{faq.question}</ThemedText>
                                <IconSymbol
                                    name={isExpanded ? "chevron.up" : "chevron.down"}
                                    size={20}
                                    color="#667085"
                                />
                            </TouchableOpacity>
                            {isExpanded && (
                                <View style={styles.answerContainer}>
                                    <ThemedText style={styles.answer}>{faq.answer}</ThemedText>
                                </View>
                            )}
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    list: {
        gap: 12,
    },
    card: {
        borderRadius: 12,
        overflow: 'hidden',
    },
    questionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
    },
    question: {
        fontSize: 14,
        fontWeight: '600',
        flex: 1,
        paddingRight: 16,
    },
    answerContainer: {
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    answer: {
        fontSize: 14,
        color: '#667085',
        lineHeight: 20,
    },
});
