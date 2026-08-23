import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface PlansTabProps {
    gymId: string;
    isOwner: boolean;
    initialPlans: any[];
    onSelectPlan?: (plan: any) => void;
}

export function getPlanFeatures(p: any): string[] {
    if (Array.isArray(p.features) && p.features.length > 0) {
        return p.features;
    }
    if (typeof p.features === 'string' && p.features.trim()) {
        try {
            const parsed = JSON.parse(p.features);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            if (typeof parsed === 'object' && parsed !== null && Array.isArray(parsed.features) && parsed.features.length > 0) {
                return parsed.features;
            }
        } catch {
            if (p.features.includes('\n') || p.features.includes(',')) {
                const list = p.features.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
                if (list.length > 0) return list;
            }
        }
    }

    const titleLower = (p.title || p.name || '').toLowerCase();
    const periodLower = (p.period || '').toLowerCase();

    if (titleLower.includes('day') || periodLower.includes('day') || titleLower.includes('pass')) {
        return [
            'Full facility & equipment access',
            'Single-day locker & shower access',
            'Cardio and strength zone access',
        ];
    }
    if (titleLower.includes('class') || periodLower.includes('session')) {
        return [
            'Admission to scheduled group class',
            'Certified coach instruction',
            'All training equipment provided',
        ];
    }
    return [
        'Full facility & equipment access',
        'Locker room & shower amenities',
        'Community events & workout tracking',
    ];
}

const CURRENCIES = ['$', '₹', '€', '£', 'A$', 'C$'] as const;

export function PlansTab({ gymId, isOwner, initialPlans, onSelectPlan }: PlansTabProps) {
    const [plans, setPlans] = useState<any[]>(initialPlans || []);
    const [showPlanForm, setShowPlanForm] = useState(false);
    const [isSavingPlan, setIsSavingPlan] = useState(false);
    const [planForm, setPlanForm] = useState({
        id: null as string | null,
        name: '',
        price: '',
        currency: '$',
        period: 'month',
        featuresText: '',
    });

    // Stay in sync when the parent refreshes gym data (e.g. after editing)
    useEffect(() => {
        setPlans(initialPlans || []);
    }, [initialPlans]);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#FF453A';

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => { });
        }
    };

    const savePlan = async () => {
        if (isSavingPlan) return;
        if (!planForm.name.trim() || !planForm.price.trim()) return;
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        setIsSavingPlan(true);
        try {
            const cleanNum = planForm.price.replace(/^[^\d.]+/, '');
            const price = parseFloat(cleanNum) || 0;
            const parsedPerks = planForm.featuresText
                .split(/\r?\n/)
                .map(s => s.trim())
                .filter(Boolean);

            const perksList = parsedPerks.length > 0
                ? parsedPerks
                : getPlanFeatures({ name: planForm.name, period: planForm.period });

            const featuresPayload = JSON.stringify({
                currency: planForm.currency,
                period: planForm.period,
                features: perksList,
            });

            const formattedPrice = `${planForm.currency}${price}`;

            if (planForm.id) {
                const { error } = await GymService.updateGymPlan(planForm.id, {
                    name: planForm.name.trim(),
                    price,
                    features: featuresPayload,
                });
                if (error) {
                    Alert.alert('Error', 'Failed to update plan.');
                    return;
                }
                setPlans(prev =>
                    prev.map(p =>
                        p.id === planForm.id
                            ? {
                                ...p,
                                title: planForm.name,
                                name: planForm.name,
                                price: formattedPrice,
                                currency: planForm.currency,
                                period: planForm.period,
                                features: perksList,
                            }
                            : p
                    )
                );
            } else {
                const { data: created, error } = await GymService.addGymPlan(gymId, {
                    name: planForm.name.trim(),
                    price,
                    features: featuresPayload,
                });
                if (error) {
                    Alert.alert('Error', 'Failed to create plan.');
                    return;
                }
                if (created) {
                    setPlans(prev => [
                        ...prev,
                        {
                            id: created.id,
                            title: created.name,
                            name: created.name,
                            price: formattedPrice,
                            currency: planForm.currency,
                            period: planForm.period,
                            features: perksList,
                        },
                    ]);
                }
            }
            setShowPlanForm(false);
            setPlanForm({ id: null, name: '', price: '', currency: '$', period: 'month', featuresText: '' });
        } finally {
            setIsSavingPlan(false);
        }
    };

    const confirmDeletePlan = (id: string) => {
        const performDelete = async () => {
            triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
            const { error } = await GymService.deleteGymPlan(id);
            if (error) {
                Alert.alert('Error', 'Failed to delete plan.');
                return;
            }
            setPlans(prev => prev.filter(p => p.id !== id));
        };

        if (Platform.OS === 'web') {
            if (window.confirm('Delete this membership plan? This cannot be undone.')) {
                performDelete();
            }
        } else {
            Alert.alert('Delete Plan', 'Delete this membership plan? This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: performDelete },
            ]);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <View>
                    <ThemedText style={styles.headingTitle}>Membership & Passes</ThemedText>
                    <ThemedText style={[styles.headingSubtitle, { color: secondaryText }]}>
                        Choose the right access tier for your fitness journey
                    </ThemedText>
                </View>
                {isOwner && (
                    <TouchableOpacity
                        onPress={() => {
                            setPlanForm({ id: null, name: '', price: '', currency: '$', period: 'month', featuresText: '' });
                            setShowPlanForm(true);
                        }}
                        style={[styles.addPlanButton, { backgroundColor: primaryColor }]}
                    >
                        <IconSymbol name="plus" size={14} color={backgroundColor} />
                        <ThemedText style={[styles.addPlanButtonText, { color: backgroundColor }]}>Add Plan</ThemedText>
                    </TouchableOpacity>
                )}
            </View>

            {plans.length > 0 ? (
                <View style={styles.planGrid}>
                    {plans.map((p: any, index: number) => {
                        const title = p.title || p.name || 'Membership Pass';
                        const rawPriceStr = String(p.price || '0');
                        const currency = p.currency || (rawPriceStr.match(/^[^\d\s]+/)?.[0]) || '$';
                        const numericPrice = rawPriceStr.replace(/^[^\d.]+/, '');
                        const priceDisplay = `${currency}${numericPrice}`;
                        const period = p.period || p.features || 'month';
                        const isFeatured = index === 0;

                        return (
                            <View
                                key={p.id || index}
                                style={[
                                    styles.planCard,
                                    {
                                        backgroundColor: cardBg,
                                        borderColor: isFeatured ? primaryColor : border,
                                    },
                                ]}
                            >
                                <View style={styles.cardHeader}>
                                    <View style={{ flex: 1 }}>
                                        <ThemedText style={styles.planTitle}>{title}</ThemedText>
                                        <View style={styles.priceRow}>
                                            <ThemedText style={[styles.planPrice, { color: primaryColor }]}>
                                                {priceDisplay}
                                            </ThemedText>
                                            <ThemedText style={[styles.planPeriod, { color: secondaryText }]}>
                                                {`/ ${period}`}
                                            </ThemedText>
                                        </View>
                                    </View>

                                    {isOwner && (
                                        <View style={styles.planActions}>
                                            <TouchableOpacity
                                                onPress={() => {
                                                    const perks = getPlanFeatures(p);
                                                    setPlanForm({
                                                        id: p.id,
                                                        name: title,
                                                        price: numericPrice,
                                                        currency: currency,
                                                        period: period,
                                                        featuresText: perks.join('\n'),
                                                    });
                                                    setShowPlanForm(true);
                                                }}
                                                style={[styles.planActionButton, { borderColor: border }]}
                                            >
                                                <IconSymbol name="pencil" size={13} color={primaryColor} />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                onPress={() => confirmDeletePlan(p.id)}
                                                style={[styles.planActionButton, { borderColor: border }]}
                                            >
                                                <IconSymbol name="trash" size={13} color={errorColor} />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>

                                <View style={[styles.divider, { backgroundColor: border }]} />

                                <View style={styles.featureList}>
                                    {getPlanFeatures(p).map((feat, fIdx) => (
                                        <View key={fIdx} style={styles.featureItem}>
                                            <IconSymbol name="checkmark.circle.fill" size={14} color={primaryColor} />
                                            <ThemedText style={[styles.featureText, { color: secondaryText }]}>
                                                {feat}
                                            </ThemedText>
                                        </View>
                                    ))}
                                </View>

                                {!isOwner && (
                                    <TouchableOpacity
                                        onPress={() => onSelectPlan && onSelectPlan(p)}
                                        style={[
                                            styles.selectButton,
                                            {
                                                backgroundColor: isFeatured ? primaryColor : 'transparent',
                                                borderColor: primaryColor,
                                            },
                                        ]}
                                    >
                                        <ThemedText
                                            style={[
                                                styles.selectButtonText,
                                                { color: isFeatured ? backgroundColor : primaryColor },
                                            ]}
                                        >
                                            Select Plan
                                        </ThemedText>
                                    </TouchableOpacity>
                                )}
                            </View>
                        );
                    })}
                </View>
            ) : (
                <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: border }]}>
                    <IconSymbol name="creditcard.fill" size={36} color={secondaryText} />
                    <ThemedText style={styles.emptyTitle}>No Plans Available</ThemedText>
                    <ThemedText style={[styles.emptyText, { color: secondaryText }]}>
                        {isOwner
                            ? 'Create membership tiers or day passes to let users join.'
                            : 'This gym has not published any membership tiers yet.'}
                    </ThemedText>
                    {isOwner && (
                        <TouchableOpacity
                            onPress={() => {
                                setPlanForm({ id: null, name: '', price: '', currency: '$', period: 'month', featuresText: '' });
                                setShowPlanForm(true);
                            }}
                            style={[styles.emptyButton, { backgroundColor: primaryColor }]}
                        >
                            <ThemedText style={[styles.emptyButtonText, { color: backgroundColor }]}>
                                Create First Plan
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* MODAL: ADD / EDIT PLAN */}
            {isOwner && showPlanForm && (
                <Modal visible={showPlanForm} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowPlanForm(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
                            <View style={styles.modalHeaderRow}>
                                <ThemedText style={styles.modalTitle}>
                                    {planForm.id ? 'Edit Plan' : 'Add Membership Plan'}
                                </ThemedText>
                                <TouchableOpacity onPress={() => setShowPlanForm(false)}>
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            </View>

                            <View style={{ gap: 14, marginVertical: 14 }}>
                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Plan Name</ThemedText>
                                    <TextInput
                                        style={[styles.modalInput, { borderColor: border, color: textColor }]}
                                        placeholder="e.g. Monthly All-Access, Day Pass"
                                        placeholderTextColor={secondaryText}
                                        value={planForm.name}
                                        onChangeText={t => setPlanForm(prev => ({ ...prev, name: t }))}
                                    />
                                </View>

                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Currency</ThemedText>
                                    <View style={styles.currencyRow}>
                                        {CURRENCIES.map(c => (
                                            <TouchableOpacity
                                                key={c}
                                                onPress={() => setPlanForm(prev => ({ ...prev, currency: c }))}
                                                style={[
                                                    styles.currencyChip,
                                                    {
                                                        borderColor: planForm.currency === c ? primaryColor : border,
                                                        backgroundColor:
                                                            planForm.currency === c ? primaryColor + '20' : 'transparent',
                                                    },
                                                ]}
                                            >
                                                <ThemedText
                                                    style={{
                                                        color: planForm.currency === c ? primaryColor : secondaryText,
                                                        fontSize: 13,
                                                        fontWeight: '700',
                                                    }}
                                                >
                                                    {c}
                                                </ThemedText>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>{`Price (${planForm.currency})`}</ThemedText>
                                    <TextInput
                                        style={[styles.modalInput, { borderColor: border, color: textColor }]}
                                        placeholder="e.g. 49.99"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="numeric"
                                        value={planForm.price}
                                        onChangeText={t => setPlanForm(prev => ({ ...prev, price: t }))}
                                    />
                                </View>

                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Billing Interval</ThemedText>
                                    <View style={styles.periodRow}>
                                        {['day', 'month', '3 months', 'year'].map(p => (
                                            <TouchableOpacity
                                                key={p}
                                                onPress={() => setPlanForm(prev => ({ ...prev, period: p }))}
                                                style={[
                                                    styles.periodChip,
                                                    {
                                                        borderColor: planForm.period === p ? primaryColor : border,
                                                        backgroundColor:
                                                            planForm.period === p ? primaryColor + '20' : 'transparent',
                                                    },
                                                ]}
                                            >
                                                <ThemedText
                                                    style={{
                                                        color: planForm.period === p ? primaryColor : secondaryText,
                                                        fontSize: 12,
                                                        fontWeight: '600',
                                                        textTransform: 'capitalize',
                                                    }}
                                                >
                                                    {p}
                                                </ThemedText>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Features & Perks (one per line)</ThemedText>
                                    <TextInput
                                        style={[
                                            styles.modalInput,
                                            { height: 80, borderColor: border, color: textColor, textAlignVertical: 'top', paddingTop: 8 },
                                        ]}
                                        placeholder="Full facility & equipment access&#10;Locker room & shower amenities&#10;Community events & workout tracking"
                                        placeholderTextColor={secondaryText}
                                        multiline
                                        value={planForm.featuresText}
                                        onChangeText={t => setPlanForm(prev => ({ ...prev, featuresText: t }))}
                                    />
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={savePlan}
                                disabled={isSavingPlan}
                                style={[styles.saveBtn, { backgroundColor: primaryColor, opacity: isSavingPlan ? 0.6 : 1 }]}
                            >
                                <ThemedText style={[styles.saveBtnText, { color: backgroundColor }]}>
                                    {isSavingPlan ? 'Saving...' : planForm.id ? 'Save Changes' : 'Create Plan'}
                                </ThemedText>
                            </TouchableOpacity>
                        </Pressable>
                    </Pressable>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 16,
        paddingBottom: 32,
        gap: 16,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 4,
    },
    headingTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    headingSubtitle: {
        fontSize: 12,
        marginTop: 2,
    },
    addPlanButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
    },
    addPlanButtonText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
    },
    planGrid: {
        gap: 14,
    },
    planCard: {
        borderRadius: 16,
        borderWidth: 1.5,
        padding: 16,
        position: 'relative',
        overflow: 'hidden',
    },
    popularBadge: {
        position: 'absolute',
        top: 0,
        right: 0,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderBottomLeftRadius: 10,
    },
    popularBadgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    planTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    planPrice: {
        fontSize: 24,
        fontWeight: '800',
    },
    planPeriod: {
        fontSize: 13,
        fontWeight: '600',
    },
    planActions: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 4,
    },
    planActionButton: {
        width: 32,
        height: 32,
        borderRadius: 8,
        borderWidth: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    divider: {
        height: 1,
        marginVertical: 12,
    },
    featureList: {
        gap: 8,
        marginBottom: 14,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    featureText: {
        fontSize: 13,
        flex: 1,
    },
    selectButton: {
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    selectButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
    emptyCard: {
        padding: 32,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        gap: 10,
        marginTop: 12,
    },
    emptyTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginTop: 4,
    },
    emptyText: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 18,
    },
    emptyButton: {
        marginTop: 10,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
    },
    emptyButtonText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '700',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        borderWidth: 1,
        padding: 20,
    },
    modalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    fieldLabel: {
        fontSize: 12,
        fontWeight: '600',
    },
    modalInput: {
        height: 44,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        fontSize: 14,
    },
    currencyRow: {
        flexDirection: 'row',
        gap: 8,
    },
    currencyChip: {
        flex: 1,
        height: 36,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    periodRow: {
        flexDirection: 'row',
        gap: 8,
    },
    periodChip: {
        flex: 1,
        height: 36,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveBtn: {
        height: 46,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    saveBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '700',
    },
});
