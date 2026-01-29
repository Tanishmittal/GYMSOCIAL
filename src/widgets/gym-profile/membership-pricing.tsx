import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface MembershipOption {
    id: string;
    title: string;
    price: string;
    period: string;
    features: string[];
    isPopular?: boolean;
}

interface MembershipPricingProps {
    options: MembershipOption[];
    onSelect?: (optionId: string) => void;
}

export function MembershipPricing({ options, onSelect }: MembershipPricingProps) {
    const cardBg = useThemeColor({}, 'card');
    const primaryColor = useThemeColor({}, 'primary');
    const borderColor = useThemeColor({}, 'border');

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Membership & Passes</ThemedText>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                <View style={styles.list}>
                    {options.map((option) => (
                        <View key={option.id} style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                            <View style={styles.cardHeader}>
                                <ThemedText style={styles.optionTitle}>{option.title}</ThemedText>
                            </View>

                            <View style={styles.priceRow}>
                                <ThemedText style={styles.price}>{option.price}</ThemedText>
                                <ThemedText style={styles.period}>/{option.period}</ThemedText>
                            </View>

                            <TouchableOpacity
                                style={[styles.button, { backgroundColor: primaryColor }]}
                                onPress={() => onSelect?.(option.id)}
                            >
                                <ThemedText style={styles.buttonText} adjustsFontSizeToFit={true}>Get Started</ThemedText>
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
        paddingHorizontal: 20,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 4,
        flexGrow: 1,
    },
    list: {
        flexDirection: 'row',
        gap: 12,
        flex: 1,
    },
    card: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        flex: 1,
        minWidth: 120,
        maxWidth: 250,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    optionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    popularBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    popularText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginTop: 8,
        marginBottom: 16,
    },
    price: {
        fontSize: 20,
        fontWeight: '800',
    },
    period: {
        fontSize: 12,
        color: '#667085',
        marginLeft: 2,
    },
    button: {
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 12,
    },
});
