import { Avatar } from '@/elements/avatar';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GymService } from '@/services/gym.service';
import type { GymMembership, GymMembershipPayment } from '@/types';
import {
    formatPlanPrice,
    formatMembershipEnd,
    formatShortDate,
    getDaysRemaining,
    getEffectiveMembershipStatus,
    getMembershipBalance,
    getPaymentStatusLabel,
    getStatusLabel,
    isExpiringSoon,
} from '@/utils/membership';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type FilterTab = 'all' | 'active' | 'pending' | 'past';

const FILTER_TABS: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'pending', label: 'Pending' },
    { key: 'past', label: 'Past' },
];

export function MyMembershipsPage() {
    const router = useRouter();
    const { gymId } = useLocalSearchParams<{ gymId?: string }>();
    const insets = useSafeAreaInsets();
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const [memberships, setMemberships] = useState<GymMembership[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

    const [paymentModalItem, setPaymentModalItem] = useState<GymMembership | null>(null);
    const [payments, setPayments] = useState<GymMembershipPayment[]>([]);
    const [paymentsLoading, setPaymentsLoading] = useState(false);

    const loadMemberships = useCallback(async (showSpinner = true) => {
        if (showSpinner) setLoading(true);
        setError(null);
        try {
            const { data, error: fetchError } = await GymService.getMyMemberships(gymId);
            if (fetchError) throw fetchError;
            setMemberships(data || []);
        } catch (err: any) {
            setError(err?.message || 'Could not load your memberships.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [gymId]);

    useFocusEffect(
        useCallback(() => {
            void loadMemberships();
        }, [loadMemberships])
    );

    const filtered = useMemo(() => {
        return memberships.filter(m => {
            if (gymId) return m.gym_id === gymId;
            const eff = getEffectiveMembershipStatus(m);
            if (activeFilter === 'all') return true;
            if (activeFilter === 'active') return eff === 'active' || eff === 'paused';
            if (activeFilter === 'pending') return eff === 'pending';
            return eff === 'expired' || eff === 'rejected' || eff === 'cancelled';
        });
    }, [memberships, activeFilter, gymId]);

    const historyRequest = useRef(0);
    const [historyFailed, setHistoryFailed] = useState(false);
    const closePayments = () => {
        historyRequest.current++;
        setPaymentModalItem(null);
    };

    const openPayments = async (item: GymMembership) => {
        const request = ++historyRequest.current;
        setPaymentModalItem(item);
        setHistoryFailed(false);
        setPayments([]);
        setPaymentsLoading(true);
        const { data, error } = await GymService.getMembershipPayments(item.id, item.gym_id, item.user_id);
        if (request !== historyRequest.current) return;
        setHistoryFailed(Boolean(error));
        setPayments(error ? [] : data);
        setPaymentsLoading(false);
    };

    const handleLeaveOrCancel = (item: GymMembership) => {
        const isPending = item.status === 'pending';
        const title = isPending ? 'Cancel Request' : 'Unsubscribe';
        const message = isPending
            ? `Withdraw your membership request for ${item.gym?.name || 'this gym'}?`
            : `Unsubscribe from ${item.gym?.name || 'this gym'}? Your payment history will be preserved.`;

        const perform = async () => {
            const { error: leaveError } = await GymService.leaveGym(item.gym_id, item.status);
            if (leaveError) {
                Alert.alert('Error', leaveError.message || 'Could not update membership.');
                return;
            }
            setMemberships(prev => prev.map(m => (m.id === item.id ? { ...m, status: 'cancelled' } : m)));
        };

        if (Platform.OS === 'web') {
            if (window.confirm(`${title}\n\n${message}`)) void perform();
        } else {
            Alert.alert(title, message, [
                { text: 'Keep', style: 'cancel' },
                { text: title, style: 'destructive', onPress: () => void perform() },
            ]);
        }
    };

    const handleReapply = async (item: GymMembership) => {
        if (!item.plan_id && item.plan_name) {
            Alert.alert('Plan Unavailable', 'Visit the gym profile to choose a current plan.');
            return;
        }
        const { error: reqError } = await GymService.requestToJoin(
            item.gym_id, item.plan_id ? { id: item.plan_id } : undefined
        );
        if (reqError) {
            Alert.alert('Error', reqError.message || 'Could not send request.');
            return;
        }
        void loadMemberships(false);
    };

    const getStatusColors = (item: GymMembership) => {
        const eff = getEffectiveMembershipStatus(item);
        switch (eff) {
            case 'active':
                return { bg: 'rgba(52, 199, 89, 0.14)', text: '#34C759', label: getStatusLabel(eff) };
            case 'pending':
                return { bg: 'rgba(255, 159, 10, 0.14)', text: '#FF9F0A', label: getStatusLabel(eff) };
            case 'paused':
                return { bg: 'rgba(10, 132, 255, 0.14)', text: '#0A84FF', label: getStatusLabel(eff) };
            case 'expired':
            case 'rejected':
            case 'cancelled':
                return { bg: 'rgba(255, 69, 58, 0.14)', text: '#FF453A', label: getStatusLabel(eff) };
            default:
                return { bg: badgeBg, text: secondaryText, label: eff };
        }
    };

    const getPaymentBadgeColors = (status?: GymMembership['payment_status']) => {
        switch (status) {
            case 'paid':
                return { bg: 'rgba(52, 199, 89, 0.14)', text: '#34C759' };
            case 'partial':
                return { bg: 'rgba(255, 159, 10, 0.14)', text: '#FF9F0A' };
            case 'overdue':
                return { bg: 'rgba(255, 69, 58, 0.14)', text: '#FF453A' };
            default:
                return { bg: badgeBg, text: secondaryText };
        }
    };

    const renderCard = ({ item }: { item: GymMembership }) => {
        const effStatus = getEffectiveMembershipStatus(item);
        const statusStyle = getStatusColors(item);
        const payStyle = getPaymentBadgeColors(item.payment_status);
        const daysLeft = getDaysRemaining(item.end_date);
        const expiringSoon = isExpiringSoon(item);
        const gymAvatar = item.gym?.config?.logoUrl || item.gym?.image_url || undefined;

        return (
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.cardHeader}>
                    <TouchableOpacity
                        style={styles.gymIdentity}
                        onPress={() => router.push(`/gym/${item.gym_id}`)}
                    >
                        <Avatar
                            source={gymAvatar}
                            name={item.gym?.name || 'Gym'}
                            size={46}
                        />
                        <View style={styles.gymMeta}>
                            <ThemedText style={styles.gymName} numberOfLines={1}>
                                {item.gym?.name || 'Gym'}
                            </ThemedText>
                            {!!item.gym?.address && (
                                <ThemedText style={[styles.gymLocation, { color: secondaryText }]} numberOfLines={1}>
                                    {item.gym.address}
                                </ThemedText>
                            )}
                        </View>
                    </TouchableOpacity>
                    <View style={[styles.pill, { backgroundColor: statusStyle.bg }]}>
                        <ThemedText style={[styles.pillText, { color: statusStyle.text }]}>
                            {statusStyle.label}
                        </ThemedText>
                    </View>
                </View>

                <View style={[styles.infoBox, { borderColor }]}>
                    <View style={styles.infoRow}>
                        <ThemedText style={[styles.infoLabel, { color: secondaryText }]}>Plan</ThemedText>
                        <ThemedText style={styles.infoValue}>
                            {item.plan_name
                                ? `${item.plan_name} (${formatPlanPrice(item.plan_price, item.plan_currency, item.plan_period)})`
                                : 'Standard Membership'}
                        </ThemedText>
                    </View>

                    {(item.start_date || item.end_date) && (
                        <View style={styles.infoRow}>
                            <ThemedText style={[styles.infoLabel, { color: secondaryText }]}>Validity</ThemedText>
                            <ThemedText style={styles.infoValue}>
                                {formatShortDate(item.start_date, item.membership_timezone)} → {formatMembershipEnd(item.end_date, item.membership_timezone)}
                            </ThemedText>
                        </View>
                    )}

                    {(effStatus === 'active' || effStatus === 'expired') && daysLeft !== null && (
                        <View style={styles.infoRow}>
                            <ThemedText style={[styles.infoLabel, { color: secondaryText }]}>Remaining</ThemedText>
                            <ThemedText
                                style={[
                                    styles.infoValue,
                                    { color: daysLeft < 0 ? '#FF453A' : expiringSoon ? '#FF9F0A' : '#34C759' },
                                ]}
                            >
                                {daysLeft < 0
                                    ? `Expired ${Math.abs(daysLeft)}d ago`
                                    : daysLeft === 0
                                        ? 'Expires today'
                                        : `${daysLeft} days left`}
                            </ThemedText>
                        </View>
                    )}

                    <View style={styles.infoRow}>
                        <ThemedText style={[styles.infoLabel, { color: secondaryText }]}>Payment</ThemedText>
                        <View style={styles.paymentRow}>
                            <View style={[styles.pill, { backgroundColor: payStyle.bg }]}>
                                <ThemedText style={[styles.pillText, { color: payStyle.text }]}>
                                    {getPaymentStatusLabel(item.payment_status)}
                                </ThemedText>
                            </View>
                            {getMembershipBalance(item) > 0 && (
                                <ThemedText style={[styles.paidText, { color: secondaryText }]}>
                                    {item.plan_currency || '$'}{getMembershipBalance(item)} due
                                </ThemedText>
                            )}
                        </View>
                    </View>
                </View>

                {item.upcoming_term && (
                    <View style={[styles.infoBox, { borderColor }]}>
                        <ThemedText>Upcoming: {item.upcoming_term.plan_name || 'Standard Membership'}</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>
                            {formatShortDate(item.upcoming_term.start_date, item.membership_timezone)} – {formatMembershipEnd(item.upcoming_term.end_date, item.membership_timezone)}
                        </ThemedText>
                        <ThemedText style={{ color: secondaryText }}>
                            {formatPlanPrice(item.upcoming_term.amount_paid, item.upcoming_term.currency)} paid · {formatPlanPrice(Math.max(0, item.upcoming_term.price - item.upcoming_term.amount_paid), item.upcoming_term.currency)} due
                        </ThemedText>
                    </View>
                )}
                {item.earlier_base_balance && item.earlier_base_balance.amount > 0 && (
                    <ThemedText style={{ color: secondaryText }}>
                        Original plan balance: {formatPlanPrice(item.earlier_base_balance.amount, item.earlier_base_balance.currency)} due
                    </ThemedText>
                )}
                {item.earlier_terms?.filter(term => term.price > term.amount_paid).map(term => (
                    <ThemedText key={term.id} style={{ color: secondaryText }}>
                        {term.plan_name || 'Earlier plan'} ({formatShortDate(term.start_date, item.membership_timezone)}): {formatPlanPrice(term.price - term.amount_paid, term.currency)} due
                    </ThemedText>
                ))}
                <View style={styles.actionsRow}>
                    <Pressable
                        style={[styles.actionBtn, { borderColor }]}
                        onPress={() => router.push(`/gym/${item.gym_id}`)}
                    >
                        <ThemedText style={styles.actionBtnText}>View Gym</ThemedText>
                    </Pressable>

                    <Pressable
                        style={[styles.actionBtn, { borderColor }]}
                        onPress={() => void openPayments(item)}
                    >
                        <ThemedText style={styles.actionBtnText}>Payments</ThemedText>
                    </Pressable>

                    {(effStatus === 'active' || effStatus === 'pending' || effStatus === 'paused') && (
                        <Pressable
                            style={[styles.actionBtn, { borderColor: 'rgba(255,69,58,0.4)' }]}
                            onPress={() => handleLeaveOrCancel(item)}
                        >
                            <ThemedText style={[styles.actionBtnText, { color: '#FF453A' }]}>
                                {effStatus === 'pending' ? 'Cancel' : 'Leave'}
                            </ThemedText>
                        </Pressable>
                    )}

                    {(effStatus === 'rejected' || effStatus === 'expired' || effStatus === 'cancelled') && (
                        <Pressable
                            style={[styles.actionBtn, { backgroundColor: primaryColor, borderColor: primaryColor }]}
                            onPress={() => void handleReapply(item)}
                        >
                            <ThemedText style={[styles.actionBtnText, { color: backgroundColor }]}>Re-apply</ThemedText>
                        </Pressable>
                    )}
                </View>
            </View>
        );
    };

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={[styles.container, { backgroundColor, paddingTop: Math.max(insets.top + 8, 16) }]}>
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <TouchableOpacity
                        style={[styles.backBtn, { borderColor }]}
                        onPress={() => router.back()}
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <IconSymbol name="chevron.left" size={20} color={primaryColor} />
                    </TouchableOpacity>
                    <ThemedText type="subtitle" style={styles.headerTitle}>{gymId ? 'My Membership' : 'My Memberships'}</ThemedText>
                    <View style={{ width: 44 }} />
                </View>

                {!gymId && <View style={styles.filterRow}>
                    {FILTER_TABS.map(tab => {
                        const selected = activeFilter === tab.key;
                        return (
                            <Pressable
                                key={tab.key}
                                style={[
                                    styles.filterChip,
                                    {
                                        backgroundColor: selected ? primaryColor : cardBg,
                                        borderColor: selected ? primaryColor : borderColor,
                                    },
                                ]}
                                onPress={() => setActiveFilter(tab.key)}
                            >
                                <ThemedText
                                    style={[
                                        styles.filterChipText,
                                        { color: selected ? backgroundColor : secondaryText },
                                    ]}
                                >
                                    {tab.label}
                                </ThemedText>
                            </Pressable>
                        );
                    })}
                </View>}

                {loading ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color={primaryColor} />
                        <ThemedText style={{ color: secondaryText, marginTop: 10 }}>Loading memberships…</ThemedText>
                    </View>
                ) : error ? (
                    <EmptyState
                        title="Could not load memberships"
                        description={error}
                        actionLabel="Try Again"
                        onActionPress={() => void loadMemberships(true)}
                    />
                ) : filtered.length === 0 ? (
                    <EmptyState
                        title={gymId ? 'No membership for this gym' : activeFilter === 'all' ? 'No gym memberships yet' : `No ${activeFilter} memberships`}
                        description={gymId ? 'Visit the gym profile to view available plans.' : 'Explore gyms near you and subscribe to a plan to track your validity and payments here.'}
                        actionLabel={gymId ? 'Open Gym Profile' : 'Discover Gyms'}
                        onActionPress={() => gymId ? router.replace(`/gym/${gymId}`) : router.push('/(tabs)/discover')}
                    />
                ) : (
                    <FlatList
                        data={filtered}
                        keyExtractor={item => item.id}
                        renderItem={renderCard}
                        contentContainerStyle={[
                            styles.listContent,
                            { paddingBottom: Math.max(insets.bottom + 24, 32) },
                        ]}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={() => {
                                    setRefreshing(true);
                                    void loadMemberships(false);
                                }}
                                tintColor={primaryColor}
                            />
                        }
                    />
                )}
            </View>

            <Modal
                visible={!!paymentModalItem}
                transparent
                animationType="fade"
                onRequestClose={closePayments}
            >
                <View style={styles.modalOverlay}>
                    <Pressable style={StyleSheet.absoluteFill} onPress={closePayments} />
                    <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.modalHeader}>
                            <ThemedText style={styles.modalTitle}>
                                Payment History • {paymentModalItem?.gym?.name || 'Gym'}
                            </ThemedText>
                            <TouchableOpacity onPress={closePayments}>
                                <IconSymbol name="xmark" size={18} color={secondaryText} />
                            </TouchableOpacity>
                        </View>
                        {paymentsLoading ? (
                            <ActivityIndicator size="small" color={primaryColor} style={{ marginVertical: 24 }} />
                        ) : historyFailed ? (
                            <TouchableOpacity accessibilityRole="button" onPress={() => paymentModalItem && void openPayments(paymentModalItem)}>
                                <ThemedText style={[styles.emptyPayments, { color: primaryColor }]}>Could not load history. Tap to retry.</ThemedText>
                            </TouchableOpacity>
                        ) : payments.length === 0 ? (
                            <ThemedText style={[styles.emptyPayments, { color: secondaryText }]}>
                                No payments recorded yet.
                            </ThemedText>
                        ) : (
                            <ScrollView style={{ maxHeight: 300 }}>
                                {payments.map(p => (
                                    <View key={p.id} style={[styles.paymentLogRow, { borderBottomColor: borderColor }]}>
                                        <View>
                                            <ThemedText style={styles.paymentLogAmount}>
                                                {p.currency}{p.amount} • {p.payment_method.toUpperCase()}
                                            </ThemedText>
                                        </View>
                                        <ThemedText style={[styles.paymentLogMeta, { color: secondaryText }]}>
                                            {formatShortDate(p.paid_at)}
                                        </ThemedText>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700' },
    filterRow: {
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        minHeight: 36,
        justifyContent: 'center',
    },
    filterChipText: { fontSize: 13, fontWeight: '600' },
    centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    listContent: { paddingHorizontal: 16, gap: 12 },
    card: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 14,
        gap: 12,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    gymIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    gymMeta: { flex: 1 },
    gymName: { fontSize: 16, fontWeight: '700' },
    gymLocation: { fontSize: 12, marginTop: 2 },
    pill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    pillText: { fontSize: 12, fontWeight: '700' },
    infoBox: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        paddingVertical: 10,
        gap: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    infoLabel: { fontSize: 13 },
    infoValue: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
    paymentRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    paidText: { fontSize: 12 },
    actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    actionBtn: {
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 10,
        borderWidth: 1,
        minHeight: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionBtnText: { fontSize: 13, fontWeight: '600' },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 20,
    },
    modalCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    modalTitle: { fontSize: 16, fontWeight: '700', flex: 1, paddingRight: 8 },
    emptyPayments: { textAlign: 'center', paddingVertical: 20, fontSize: 14 },
    paymentLogRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    paymentLogAmount: { fontSize: 14, fontWeight: '600' },
    paymentLogMeta: { fontSize: 12, marginTop: 2 },
});
