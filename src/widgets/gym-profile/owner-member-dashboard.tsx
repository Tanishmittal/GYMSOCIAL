// Intentionally paused in V1. Preserve this implementation. See docs/gym-subscriptions.md.
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { withTimeout } from '@/utils/with-timeout';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import type {
    GymMembership,
    GymMembershipPayment,
    GymMembershipTerm,
    GymPlanSummary,
    MembershipStatus,
    PaymentMethod,
} from '@/types';
import {
    formatMembershipEnd,
    formatPlanPrice,
    formatShortDate,
    getDaysRemaining,
    getEffectiveMembershipStatus,
    getMembershipBalance,
    hasMembershipBalanceDue,
    getPaymentStatusLabel,
    getStatusLabel,
    isExpiringSoon,
    PAYMENT_METHODS,
} from '@/utils/membership';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type MemberFilter = 'all' | 'active' | 'expiring' | 'unpaid' | 'paused' | 'expired' | 'cancelled' | 'rejected';

const FILTERS: { key: MemberFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'rejected', label: 'Declined' },
    { key: 'paused', label: 'Paused' },
    { key: 'expired', label: 'Expired' },
    { key: 'cancelled', label: 'Cancelled' },
];

function isCurrentSubscription(status: GymMembership['status']) {
    return status === 'active' || status === 'paused';
}

export function normalizePlanSummary(raw: any): GymPlanSummary {
    const rawPrice = typeof raw?.price === 'number'
        ? raw.price
        : parseFloat(String(raw?.price ?? '').replace(/^[^\d.]+/, ''));
    const currencyMatch = typeof raw?.price === 'string' ? raw.price.match(/^[^\d.\s]+/) : null;
    return {
        id: raw?.id || null,
        name: raw?.title || raw?.name || 'Plan',
        price: Number.isNaN(rawPrice) ? null : rawPrice,
        currency: raw?.currency || currencyMatch?.[0] || '$',
        period: raw?.period || 'month',
    };
}

interface OwnerMemberDashboardProps {
    gymId: string;
    members: GymMembership[];
    plans: any[];
    onRefreshMembers: () => Promise<void>;
    onRemoveMember: (membershipId: string, name: string) => void;
}

function createPaymentRequestKey() {
    return `payment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function OwnerMemberDashboard({
    gymId,
    members,
    plans,
    onRefreshMembers,
    onRemoveMember,
}: OwnerMemberDashboardProps) {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const border = borderColor;
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const normalizedPlans = useMemo(() => (plans || []).map(normalizePlanSummary), [plans]);

    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [activeFilter, setActiveFilter] = useState<MemberFilter>('all');

    // Add Member modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [userQuery, setUserQuery] = useState('');
    const [userResults, setUserResults] = useState<any[]>([]);
    const [searchingUsers, setSearchingUsers] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any | null>(null);
    const [selectedAddPlanIdx, setSelectedAddPlanIdx] = useState<number>(0);
    const [addPaymentAmount, setAddPaymentAmount] = useState('');
    const [addPaymentMethod, setAddPaymentMethod] = useState<PaymentMethod | null>(null);
    const [addNotes, setAddNotes] = useState('');
    const [savingAdd, setSavingAdd] = useState(false);

    // Manage Member modal state
    const [managedMember, setManagedMember] = useState<GymMembership | null>(null);
    const [manageTab, setManageTab] = useState<'overview' | 'payment'>('overview');
    const [showPlanChoices, setShowPlanChoices] = useState(false);
    const paymentHistoryRequest = useRef(0);
    const invalidateHistory = useCallback(() => { paymentHistoryRequest.current++; }, []);
    const [memberPayments, setMemberPayments] = useState<GymMembershipPayment[]>([]);
    const [loadingPayments, setLoadingPayments] = useState(false);
    const [paymentHistoryError, setPaymentHistoryError] = useState(false);
    const [paymentSaved, setPaymentSaved] = useState(false);
    const [payAmount, setPayAmount] = useState('');
    const [payMethod, setPayMethod] = useState<PaymentMethod | null>(null);
    const [payNotes, setPayNotes] = useState('');
    const [paymentTermId, setPaymentTermId] = useState<string | null>(null);
    // Reconcile the open sheet only when a new roster arrives. Never move a draft
    // to a different billing term without clearing its amount.
    const [savingAction, setSavingAction] = useState(false);
    const [previousRoster, setPreviousRoster] = useState(members);
    if (previousRoster !== members && !savingAction) {
        setPreviousRoster(members);
        if (managedMember) {
            const fresh = members.find(row => row.id === managedMember.id) ?? null;
            if (fresh?.current_term?.id !== managedMember.current_term?.id) {
                setPaymentTermId(fresh?.current_term?.id ?? null);
                setPayAmount('');
                setPayNotes('');
                setPayMethod(null);
                setPaymentSaved(false);
            }
            setManagedMember(fresh);
        }
    }
    const paymentAttempt = useRef<{ input: string; key: string; balance: number } | null>(null);

    const stats = useMemo(() => {
        let active = 0;
        let expiring = 0;
        let unpaid = 0;
        for (const m of members) {
            const eff = getEffectiveMembershipStatus(m);
            if (eff === 'active') active++;
            if (isExpiringSoon(m)) expiring++;
            if (isCurrentSubscription(eff) && hasMembershipBalanceDue(m)) unpaid++;
        }
        return { active, expiring, unpaid };
    }, [members]);

    const filteredMembers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return members.filter(m => {
            const eff = getEffectiveMembershipStatus(m);
            const name = (m.user?.full_name || m.user?.username || '').toLowerCase();
            if (q && !name.includes(q)) return false;

            if (activeFilter === 'all') return true;
            if (activeFilter === 'expiring') return isExpiringSoon(m);
            if (activeFilter === 'unpaid') {
                return isCurrentSubscription(eff) && hasMembershipBalanceDue(m);
            }
            return eff === activeFilter;
        });
    }, [members, searchQuery, activeFilter]);

    const searchId = useRef(0);
    const handleSearchUsers = async (text: string) => {
        const id = ++searchId.current;
        setUserQuery(text);
        if (text.trim().length < 2) {
            setSearchingUsers(false);
            setUserResults([]);
            return;
        }
        setSearchingUsers(true);
        const { data } = await withTimeout(GymService.searchUsersForMembership(text)).catch(() => ({ data: [] }));
        if (id !== searchId.current) return;
        setUserResults(data || []);
        setSearchingUsers(false);
    };

    const handleAddMember = async () => {
        if (!selectedUser || savingAdd) return;
        setSavingAdd(true);
        try {
            const chosenPlan = normalizedPlans[selectedAddPlanIdx];
            const amount = Number(addPaymentAmount);
            if (!Number.isFinite(amount) || amount < 0 || (addPaymentAmount.trim() && !/^\d+(\.\d{1,2})?$/.test(addPaymentAmount.trim()))) {
                Alert.alert('Invalid Amount', 'Enter an amount with up to two decimal places.');
                return;
            }
            if (amount > (chosenPlan?.price ?? 0)) {
                Alert.alert('Invalid Amount', 'Enter an amount within the selected plan price.');
                return;
            }
            if (amount > 0 && !addPaymentMethod) {
                Alert.alert('Payment Method Required', 'Select how the payment was received.');
                return;
            }

            const { error } = await withTimeout(GymService.addMemberManually(gymId, selectedUser.id, {
                plan: chosenPlan,
                amount,
                paymentMethod: addPaymentMethod ?? undefined,
                notes: addNotes,
            }));
            if (error) throw error;

            await onRefreshMembers();
            setShowAddModal(false);
            setAddPaymentAmount('');
            setAddPaymentMethod(null);
            setSelectedUser(null);
            setUserQuery('');
            setUserResults([]);
            setAddNotes('');
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not add subscriber.');
        } finally {
            setSavingAdd(false);
        }
    };

    const loadPaymentHistory = useCallback(async (member: GymMembership, background = false) => {
        const request = ++paymentHistoryRequest.current;
        setPaymentHistoryError(false);
        if (!background) setLoadingPayments(true);
        const { data, error } = await withTimeout(GymService.getMembershipPayments(member.id, member.gym_id, member.user_id))
            .catch(error => ({ data: [], error }));
        if (request === paymentHistoryRequest.current) {
            setMemberPayments(data);
            setPaymentHistoryError(Boolean(error));
            setLoadingPayments(false);
        }
    }, []);

    useEffect(() => {
        if (!managedMember) return;
        const timer = setTimeout(() => void loadPaymentHistory(managedMember, true), 0);
        return () => {
            clearTimeout(timer);
            invalidateHistory();
        };
    }, [managedMember, loadPaymentHistory, invalidateHistory]);

    const openManageMember = (member: GymMembership, tab: typeof manageTab = 'overview') => {
        setManagedMember(member);
        setManageTab(tab);
        setShowPlanChoices(false);
        setMemberPayments([]);
        setPaymentSaved(false);
        setPaymentTermId(member.current_term?.id ?? null);
        setPayAmount('');
        setPayMethod(null);
        setPayNotes('');
        setLoadingPayments(true);
    };

    const handleRecordPayment = async () => {
        if (!managedMember || savingAction) return;
        const amount = Number(payAmount);
        if (!amountValid || !selectedPlan) {
            Alert.alert('Check amount', 'Enter a positive amount within the balance, with up to two decimal places.');
            return;
        }
        if (!payMethod) {
            Alert.alert('Payment Method Required', 'Choose how you received the payment.');
            return;
        }
        const currency = selectedPlan.currency || '$';
        const input = JSON.stringify([managedMember.id, paymentTermId, amount, currency, payMethod, payNotes.trim()]);
        if (paymentAttempt.current?.input !== input) {
            paymentAttempt.current = { input, key: createPaymentRequestKey(), balance: dueCents / 100 };
        }
        const { key: requestKey, balance: expectedBalance } = paymentAttempt.current;

        let recorded = false;
        setPaymentSaved(false);
        setSavingAction(true);
        try {
            const { error } = await withTimeout(GymService.recordPayment(managedMember.id, {
                amount,
                paymentMethod: payMethod,
                notes: payNotes,
                requestKey,
                termId: paymentTermId,
                expectedBalance,
                currency,
            }), 20000);
            if (error) throw error;

            recorded = true;
            paymentAttempt.current = null;
            setPayAmount('');
            setPayMethod(null);
            setPayNotes('');
            setPaymentSaved(true);
            const { data, error: refreshError } = await withTimeout(GymService.getManagedMembership(managedMember.id));
            if (refreshError || !data) throw refreshError || new Error('Could not refresh the record.');
            setManagedMember(data);

            await onRefreshMembers();
        } catch (err: any) {
            if (recorded) {
                setManagedMember(null);
                Alert.alert('Payment recorded', 'Could not refresh the balance. Refresh the member list before making another entry.');
            } else if (err?.code === 'GS001') {
                paymentAttempt.current = null;
                setPayAmount('');
                setManageTab('overview');
                Alert.alert('Balance changed', err.message);
                await Promise.allSettled([onRefreshMembers(), loadPaymentHistory(managedMember)]);
            } else if (!err?.code) {
                Alert.alert('Payment not confirmed', 'Check payment history before entering another payment. If you retry, keep the same amount, method and note.');
                await Promise.allSettled([onRefreshMembers(), loadPaymentHistory(managedMember)]);
            } else {
                Alert.alert('Error', err.message || 'Could not record payment.');
            }
        } finally {
            setSavingAction(false);
        }
    };

    const scheduleTerm = async (member: GymMembership, planId: string | null, expected: GymMembershipTerm) => {
        setSavingAction(true);
        try {
            const { error } = await withTimeout(GymService.scheduleMembership(member.id, planId, expected));
            if (error) throw error;
            const { data, error: refreshError } = await withTimeout(GymService.getManagedMembership(member.id));
            if (refreshError) throw refreshError;
            if (data) {
                setManagedMember(data);
                setShowPlanChoices(false);
                setPaymentTermId(data.current_term?.id ?? null);
            }
            await onRefreshMembers();
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not schedule the membership.');
        } finally {
            setSavingAction(false);
        }
    };

    const previewTerm = async (planId: string | null) => {
        if (!managedMember || savingAction) return;
        setSavingAction(true);
        try {
            const { data, error } = await withTimeout(GymService.scheduleMembership(managedMember.id, planId));
            if (error || !data) throw error || new Error('Could not preview the membership.');
            const timezone = managedMember.membership_timezone;
            const price = formatPlanPrice(data.price, data.currency);
            Alert.alert(
                planId ? 'Schedule Plan Change' : 'Renew Membership',
                `${data.plan_name || 'Standard Membership'} · ${price}
Starts ${formatShortDate(data.start_date, timezone)} · Valid through ${formatMembershipEnd(data.end_date, timezone)}`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Confirm', onPress: () => void scheduleTerm(managedMember, planId, data) },
                ],
            );
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not preview the membership.');
        } finally {
            setSavingAction(false);
        }
    };

    const handleStatusUpdate = async (status: MembershipStatus) => {
        if (!managedMember || savingAction) return;
        setSavingAction(true);
        try {
            const { data, error } = await withTimeout(GymService.updateMembership(managedMember.id, { status }));
            if (error) throw error;
            if (data) setManagedMember(data);
            await onRefreshMembers();
        } catch (err: any) {
            Alert.alert('Error', err?.message || 'Could not update status.');
        } finally {
            setSavingAction(false);
        }
    };

    const managedStatus = managedMember ? getEffectiveMembershipStatus(managedMember) : null;
    const currentBalance = managedMember ? getMembershipBalance(managedMember) : 0;
    const paymentTerms = managedMember
        ? [managedMember.current_term, managedMember.upcoming_term, ...(managedMember.earlier_terms ?? [])]
            .filter((term): term is GymMembershipTerm => !!term)
        : [];
    const upcoming = managedMember?.upcoming_term;
    const basePayment = managedMember?.earlier_base_balance;
    const baseStart = basePayment?.startDate ?? (basePayment ? null : managedMember?.start_date);
    const paymentOptions = managedMember ? [
        {
            id: null,
            label: basePayment ? 'Original plan' : 'Current plan',
            name: (basePayment ? basePayment.planName : managedMember.plan_name) || 'Standard Membership',
            date: baseStart ? formatShortDate(baseStart, managedMember.membership_timezone) : null,
            balance: basePayment?.amount ?? currentBalance,
            currency: basePayment?.currency ?? managedMember.plan_currency,
            due: formatPlanPrice(basePayment?.amount ?? currentBalance, basePayment?.currency ?? managedMember.plan_currency),
        },
        ...paymentTerms.map(term => ({
            id: term.id,
            label: term.id === upcoming?.id ? 'Upcoming plan' : term.id === managedMember.current_term?.id ? 'Current plan' : 'Earlier plan',
            name: term.plan_name || 'Standard Membership',
            date: formatShortDate(term.start_date, managedMember.membership_timezone),
            balance: Math.max(0, term.price - term.amount_paid),
            currency: term.currency,
            due: formatPlanPrice(Math.max(0, term.price - term.amount_paid), term.currency),
        })),
    ] : [];
    const selectedPlan = paymentOptions.find(option => option.id === paymentTermId);
    const dueCents = Math.round((selectedPlan?.balance ?? 0) * 100);
    const receivedCents = Math.round(Number(payAmount) * 100);
    const amountValid = /^\d+(\.\d{1,2})?$/.test(payAmount.trim()) && receivedCents > 0 && receivedCents <= dueCents;
    const canRecord = amountValid && !!payMethod && !savingAction;
    const canSchedule = !!managedStatus && ['active', 'expired', 'paused'].includes(managedStatus) && !upcoming;
    const alternativePlans = normalizedPlans.filter(plan => !!plan.id && plan.id !== managedMember?.plan_id);
    const closeManage = () => {
        if (savingAction) return;
        invalidateHistory();
        setManagedMember(null);
    };

    return (
        <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
            <View style={styles.headerRow}>
                <View style={styles.titleWithIcon}>
                    <IconSymbol name="person.2.fill" size={16} color={primaryColor} />
                    <ThemedText style={styles.categoryTitle}>Subscriptions</ThemedText>
                </View>
                <TouchableOpacity
                    style={[styles.addBtn, { backgroundColor: primaryColor }]}
                    onPress={() => {
                        setAddPaymentAmount('');
                        setAddPaymentMethod(null);
                        setShowAddModal(true);
                    }}
                    accessibilityRole="button"
                >
                    <IconSymbol name="plus" size={13} color={backgroundColor} />
                    <ThemedText style={[styles.addBtnText, { color: backgroundColor }]}>Add Subscriber</ThemedText>
                </TouchableOpacity>
            </View>

            <View style={styles.kpiRow}>
                {(['active', 'expiring', 'unpaid'] as const).map(key => {
                    const selected = key === activeFilter;
                    const label = { active: 'Active', expiring: 'Expiring', unpaid: 'Unpaid' }[key];
                    const color = selected ? backgroundColor : textColor;
                    return (
                        <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }}
                            accessibilityLabel={label + ' ' + stats[key]}
                            onPress={() => { setShowFilters(false); setActiveFilter(selected ? 'all' : key); }}
                            style={[styles.kpiBox, { borderColor, backgroundColor: selected ? primaryColor : cardBg }]}>
                            <ThemedText style={[styles.kpiNum, { color }]}>{stats[key]}</ThemedText>
                            <ThemedText style={[styles.kpiLabel, { color }]}>{label}</ThemedText>
                        </Pressable>
                    );
                })}
            </View>
            <View style={styles.memberTop}>
                <View style={[styles.searchBox, { flex: 1, borderColor, backgroundColor: badgeBg }]}>
                    <IconSymbol name="magnifyingglass" size={15} color={secondaryText} />
                    <TextInput style={[styles.searchInput, { color: textColor }]}
                        placeholder="Search subscribers" placeholderTextColor={secondaryText}
                        value={searchQuery} onChangeText={setSearchQuery} />
                </View>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: showFilters }}
                    style={[styles.filterChip, { borderColor }]} onPress={() => setShowFilters(!showFilters)}>
                    <ThemedText style={styles.filterText}>{showFilters ? 'Close' : 'More filters'}</ThemedText>
                </Pressable>
            </View>
            {showFilters && (
                <View style={styles.filterRow}>
                    {FILTERS.map(f => (
                        <Pressable key={f.key} accessibilityRole="button" accessibilityState={{ selected: activeFilter === f.key }}
                            onPress={() => { setActiveFilter(f.key); setShowFilters(false); }}
                            style={[styles.filterChip, { borderColor, backgroundColor: activeFilter === f.key ? badgeBg : cardBg }]}>
                            <ThemedText style={styles.filterText}>{f.label}</ThemedText>
                        </Pressable>
                    ))}
                </View>
            )}
            {(activeFilter !== 'all' || !!searchQuery) && (
                <View style={styles.headerRow}>
                    <ThemedText style={styles.manageDetail}>
                        {FILTERS.find(f => f.key === activeFilter)?.label ?? activeFilter.charAt(0).toUpperCase() + activeFilter.slice(1)} ({filteredMembers.length})
                    </ThemedText>
                    <Pressable accessibilityRole="button" hitSlop={10} onPress={() => {
                        setSearchQuery(''); setActiveFilter('all'); setShowFilters(false);
                    }}>
                        <ThemedText style={[styles.quickLabel, { color: primaryColor }]}>Clear filters</ThemedText>
                    </Pressable>
                </View>
            )}

            {/* Member List */}
            {filteredMembers.length === 0 ? (
                <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                    {members.length ? 'No subscribers match this filter.' : 'No subscriptions yet.'}
                </ThemedText>
            ) : (
                <View style={styles.memberList}>
                    {filteredMembers.map(m => {
                        const eff = getEffectiveMembershipStatus(m);
                        const days = isCurrentSubscription(eff) ? getDaysRemaining(m.end_date) : null;
                        const expiring = isExpiringSoon(m);
                        const payColor = m.payment_status === 'paid' ? '#34C759' : m.payment_status === 'partial' ? '#0A84FF' : '#FF9F0A';

                        return (
                            <View key={m.id} style={[styles.memberRow, { borderColor }]}>
                                <View style={styles.memberTop}>
                                    <TouchableOpacity
                                        style={styles.memberMain}
                                        onPress={() => void openManageMember(m)}
                                    >
                                        <Avatar
                                            name={m.user?.full_name || m.user?.username || undefined}
                                            uri={m.user?.avatar_url || undefined}
                                            size={44}
                                            isVerified={Boolean(m.user?.is_verified)}
                                        />
                                        <View style={styles.memberMeta}>
                                            <View style={styles.memberNameRow}>
                                                <ThemedText style={styles.memberName} numberOfLines={1}>
                                                    {m.user?.full_name || m.user?.username || 'Athlete'}
                                                </ThemedText>
                                                {isCurrentSubscription(eff) && <View style={[styles.miniPill, { backgroundColor: badgeBg }]}>
                                                    <ThemedText style={[styles.miniPillText, { color: payColor }]}>
                                                        {getPaymentStatusLabel(m.payment_status)}
                                                    </ThemedText>
                                                </View>}
                                            </View>
                                            <ThemedText style={[styles.memberSub, { color: secondaryText }]} numberOfLines={1}>
                                                {m.plan_name || 'Standard'} • {getStatusLabel(eff)}
                                                {days !== null
                                                    ? days < 0
                                                        ? ` (${Math.abs(days)}d overdue)`
                                                        : ` (${days}d left)`
                                                    : ''}
                                            </ThemedText>
                                            {expiring && (
                                                <ThemedText style={{ fontSize: 11, color: '#FF9F0A', fontWeight: '600' }}>
                                                    Expiring soon • Ends {formatMembershipEnd(m.end_date, m.membership_timezone)}
                                                </ThemedText>
                                            )}
                                        </View>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.manageBtn, { borderColor }]}
                                        onPress={() => void openManageMember(m)}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Manage ${m.user?.full_name || 'subscriber'}`}
                                    >
                                        <ThemedText style={[styles.manageBtnText, { color: primaryColor }]}>Manage</ThemedText>
                                    </TouchableOpacity>
                                </View>
                                {isCurrentSubscription(eff) && hasMembershipBalanceDue(m) && (
                                    <Pressable accessibilityRole="button"
                                        accessibilityLabel={`Record payment for ${m.user?.full_name || m.user?.username || 'subscriber'}`}
                                        onPress={() => openManageMember(m, 'payment')}
                                        style={[styles.quickPayment, { backgroundColor: badgeBg }]}>
                                        <ThemedText style={[styles.quickLabel, { color: primaryColor }]}>Record payment</ThemedText>
                                        {getMembershipBalance(m) > 0 && (
                                            <ThemedText style={styles.manageDetail}>{formatPlanPrice(getMembershipBalance(m), m.plan_currency)} due now</ThemedText>
                                        )}
                                    </Pressable>
                                )}
                            </View>
                        );
                    })}
                </View>
            )}

            {/* ADD MEMBER MODAL */}
            <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={() => setShowAddModal(false)}>
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowAddModal(false)} />
                    <View style={[styles.modalCard, { backgroundColor: cardBg, borderColor }]}>
                        <View style={styles.modalHeader}>
                            <ThemedText style={styles.modalTitle}>Add Subscriber Manually</ThemedText>
                            <TouchableOpacity onPress={() => setShowAddModal(false)}>
                                <IconSymbol name="xmark" size={18} color={secondaryText} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
                            {!selectedUser ? (
                                <>
                                    <TextInput
                                        style={[styles.input, { borderColor, color: textColor }]}
                                        placeholder="Search GymSocial user by name or @username..."
                                        placeholderTextColor={secondaryText}
                                        value={userQuery}
                                        onChangeText={t => void handleSearchUsers(t)}
                                    />
                                    {searchingUsers && <ActivityIndicator size="small" color={primaryColor} />}
                                    {userResults.map(u => (
                                        <TouchableOpacity
                                            key={u.id}
                                            style={[styles.userPickRow, { borderColor }]}
                                            onPress={() => setSelectedUser(u)}
                                        >
                                            <Avatar name={u.full_name || u.username} uri={u.avatar_url} size={36} />
                                            <View style={{ flex: 1 }}>
                                                <ThemedText style={{ fontWeight: '600' }}>{u.full_name || u.username}</ThemedText>
                                                {!!u.username && (
                                                    <ThemedText style={{ fontSize: 12, color: secondaryText }}>@{u.username}</ThemedText>
                                                )}
                                            </View>
                                            <ThemedText style={{ color: primaryColor, fontWeight: '700', fontSize: 12 }}>Select</ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </>
                            ) : (
                                <>
                                    <View style={[styles.userPickRow, { borderColor }]}>
                                        <Avatar name={selectedUser.full_name || selectedUser.username} uri={selectedUser.avatar_url} size={38} />
                                        <ThemedText style={{ flex: 1, fontWeight: '700' }}>
                                            {selectedUser.full_name || selectedUser.username}
                                        </ThemedText>
                                        <TouchableOpacity onPress={() => setSelectedUser(null)}>
                                            <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '700' }}>Change</ThemedText>
                                        </TouchableOpacity>
                                    </View>

                                    {normalizedPlans.length > 0 && (
                                        <View style={{ gap: 6 }}>
                                            <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>Select Plan</ThemedText>
                                            <View style={styles.chipWrap}>
                                                {normalizedPlans.map((p, idx) => {
                                                    const sel = selectedAddPlanIdx === idx;
                                                    return (
                                                        <Pressable
                                                            key={`${p.id || p.name}-${idx}`}
                                                            onPress={() => setSelectedAddPlanIdx(idx)}
                                                            style={[
                                                                styles.choiceChip,
                                                                {
                                                                    borderColor: sel ? primaryColor : border,
                                                                    backgroundColor: sel ? primaryColor : 'transparent',
                                                                },
                                                            ]}
                                                        >
                                                            <ThemedText style={{ fontSize: 12, fontWeight: '600', color: sel ? backgroundColor : textColor }}>
                                                                {p.name} ({formatPlanPrice(p.price, p.currency, p.period)})
                                                            </ThemedText>
                                                        </Pressable>
                                                    );
                                                })}
                                            </View>
                                        </View>
                                    )}

                                    <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>
                                        Amount due: {formatPlanPrice(Math.max(0, (normalizedPlans[selectedAddPlanIdx]?.price ?? 0) - (Number(addPaymentAmount) || 0)), normalizedPlans[selectedAddPlanIdx]?.currency)}
                                    </ThemedText>
                                    <TextInput
                                        style={[styles.input, { color: textColor, borderColor }]}
                                        accessibilityLabel="Amount received"
                                        placeholder="Amount received (0)"
                                        placeholderTextColor={secondaryText}
                                        keyboardType="decimal-pad"
                                        value={addPaymentAmount}
                                        onChangeText={setAddPaymentAmount}
                                    />
                                    {Number(addPaymentAmount) > 0 && (
                                        <View style={{ gap: 6 }}>
                                            <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>Payment Method</ThemedText>
                                            <View style={styles.chipWrap}>
                                                {PAYMENT_METHODS.map(pm => {
                                                    const sel = addPaymentMethod === pm.value;
                                                    return (
                                                        <Pressable
                                                            key={pm.value}
                                                            onPress={() => setAddPaymentMethod(pm.value)}
                                                            style={[
                                                                styles.choiceChip,
                                                                {
                                                                    borderColor: sel ? primaryColor : border,
                                                                    backgroundColor: sel ? primaryColor : 'transparent',
                                                                },
                                                            ]}
                                                        >
                                                            <ThemedText style={{ fontSize: 12, fontWeight: '600', color: sel ? backgroundColor : textColor }}>
                                                                {pm.label}
                                                            </ThemedText>
                                                        </Pressable>
                                                    );
                                                })}
                                            </View>
                                        </View>
                                    )}

                                    <TextInput
                                        style={[styles.input, { borderColor, color: textColor }]}
                                        placeholder="Optional note (e.g. Paid via GPay)"
                                        placeholderTextColor={secondaryText}
                                        value={addNotes}
                                        onChangeText={setAddNotes}
                                    />

                                    <Pressable
                                        style={[styles.primaryBtn, { backgroundColor: primaryColor, opacity: savingAdd ? 0.6 : 1 }]}
                                        disabled={savingAdd}
                                        onPress={() => void handleAddMember()}
                                    >
                                        <ThemedText style={[styles.primaryBtnText, { color: backgroundColor }]}>
                                            {savingAdd ? 'Adding…' : 'Activate Membership'}
                                        </ThemedText>
                                    </Pressable>
                                </>
                            )}
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal visible={!!managedMember} transparent animationType="slide" onRequestClose={closeManage}>
                <KeyboardAvoidingView
                    style={[styles.modalOverlay, styles.manageOverlay]}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <Pressable style={StyleSheet.absoluteFill} onPress={closeManage} accessible={false} />
                    {managedMember && managedStatus && (
                        <View style={[styles.manageSheet, { backgroundColor: cardBg, borderColor, paddingBottom: Math.max(insets.bottom, 12) }]}>
                            <View style={[styles.manageHandle, { backgroundColor: borderColor }]} />
                            <View style={[styles.manageHeader, { borderBottomColor: borderColor }]}>
                                <Pressable
                                    style={styles.manageIdentity}
                                    accessibilityRole="button"
                                    accessibilityLabel="Open subscriber profile"
                                    disabled={savingAction || !managedMember.user?.id}
                                    onPress={() => {
                                        const userId = managedMember.user?.id;
                                        if (!userId) return;
                                        closeManage();
                                        router.push({ pathname: '/user/[id]' as any, params: { id: userId } });
                                    }}
                                >
                                    <Avatar
                                        name={managedMember.user?.full_name || managedMember.user?.username || undefined}
                                        uri={managedMember.user?.avatar_url || undefined}
                                        size={44}
                                    />
                                    <View style={styles.manageIdentityText}>
                                        <View style={styles.manageTitleRow}>
                                            <ThemedText style={styles.modalTitle} numberOfLines={1}>
                                                {managedMember.user?.full_name || managedMember.user?.username || 'Subscriber'}
                                            </ThemedText>
                                            <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                                                <ThemedText
                                                    style={[
                                                        styles.statusBadgeText,
                                                        {
                                                            color:
                                                                managedStatus === 'active'
                                                                    ? '#34C759'
                                                                    : managedStatus === 'paused'
                                                                        ? '#FF9F0A'
                                                                        : managedStatus === 'expired'
                                                                            ? '#E14B4B'
                                                                            : secondaryText,
                                                        },
                                                    ]}
                                                >
                                                    {getStatusLabel(managedStatus)}
                                                </ThemedText>
                                            </View>
                                        </View>
                                        <View style={styles.manageSubRow}>
                                            <ThemedText style={[styles.manageDetail, { color: secondaryText }]} numberOfLines={1}>
                                                {managedMember.plan_name || 'Standard Membership'}
                                            </ThemedText>
                                            {!!managedMember.user?.id && (
                                                <IconSymbol name="chevron.right" size={12} color={secondaryText} />
                                            )}
                                        </View>
                                    </View>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Close manage subscriber"
                                    disabled={savingAction}
                                    onPress={closeManage}
                                    style={styles.manageClose}
                                >
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </Pressable>
                            </View>

                            <View style={[styles.manageTabs, { borderBottomColor: borderColor }]}>
                                {([
                                    { key: 'overview', label: 'Overview' },
                                    { key: 'payment', label: 'Record Payment' },
                                ] as const).map(tab => {
                                    const active = manageTab === tab.key;
                                    return (
                                        <Pressable
                                            key={tab.key}
                                            accessibilityRole="tab"
                                            accessibilityState={{ selected: active, disabled: savingAction }}
                                            disabled={savingAction}
                                            onPress={() => setManageTab(tab.key)}
                                            style={[
                                                styles.manageTab,
                                                { borderBottomColor: active ? primaryColor : 'transparent' },
                                            ]}
                                        >
                                            <ThemedText
                                                style={[
                                                    styles.manageLabel,
                                                    { color: active ? textColor : secondaryText },
                                                ]}
                                            >
                                                {tab.label}
                                            </ThemedText>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <ScrollView key={manageTab} keyboardShouldPersistTaps="always" contentContainerStyle={styles.manageContent}>
                                {manageTab === 'overview' ? (
                                    <>
                                        {/* Snapshot Card */}
                                        <View style={[styles.manageSummary, { backgroundColor: badgeBg }]}>
                                            <View style={styles.manageBalanceRow}>
                                                <View style={styles.manageIdentityText}>
                                                    <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>Balance Due</ThemedText>
                                                    <ThemedText
                                                        style={[
                                                            styles.manageBalanceValue,
                                                            { color: currentBalance > 0 ? textColor : '#34C759' },
                                                        ]}
                                                    >
                                                        {currentBalance > 0
                                                            ? formatPlanPrice(currentBalance, managedMember.plan_currency)
                                                            : 'Paid in full'}
                                                    </ThemedText>
                                                </View>
                                                <View style={[styles.statusBadge, { backgroundColor: cardBg }]}>
                                                    <ThemedText
                                                        style={[
                                                            styles.statusBadgeText,
                                                            {
                                                                color:
                                                                    managedMember.payment_status === 'paid'
                                                                        ? '#34C759'
                                                                        : managedMember.payment_status === 'partial'
                                                                            ? '#0A84FF'
                                                                            : '#FF9F0A',
                                                            },
                                                        ]}
                                                    >
                                                        {getPaymentStatusLabel(managedMember.payment_status)}
                                                    </ThemedText>
                                                </View>
                                            </View>

                                            {(managedMember.start_date || managedMember.end_date) && (
                                                <View style={[styles.manageMetaRow, { borderTopColor: borderColor }]}>
                                                    <IconSymbol name="calendar" size={13} color={secondaryText} />
                                                    <ThemedText style={[styles.manageDetail, { color: secondaryText, flex: 1 }]}>
                                                        {managedMember.start_date ? `Started ${formatShortDate(managedMember.start_date, managedMember.membership_timezone)}` : ''}
                                                        {managedMember.start_date && managedMember.end_date ? ' · ' : ''}
                                                        {managedMember.end_date
                                                            ? `${managedStatus === 'expired' || managedStatus === 'cancelled' ? 'Scheduled end' : 'Valid through'} ${formatMembershipEnd(managedMember.end_date, managedMember.membership_timezone)}`
                                                            : ''}
                                                    </ThemedText>
                                                </View>
                                            )}
                                            {upcoming && (
                                                <View style={styles.manageMetaRow}>
                                                    <IconSymbol name="clock.fill" size={13} color={primaryColor} />
                                                    <ThemedText style={[styles.manageDetail, { color: textColor, flex: 1 }]}>
                                                        Next: {upcoming.plan_name || 'Standard Membership'} ({formatPlanPrice(upcoming.price, upcoming.currency)}) on {formatShortDate(upcoming.start_date, managedMember.membership_timezone)}
                                                    </ThemedText>
                                                </View>
                                            )}
                                            {!!managedMember.owner_notes && (
                                                <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                    Note: {managedMember.owner_notes}
                                                </ThemedText>
                                            )}
                                        </View>

                                        {/* Quick Actions */}
                                        <View style={styles.quickActionRow}>
                                            <Pressable
                                                accessibilityRole="button"
                                                disabled={savingAction}
                                                onPress={() => setManageTab('payment')}
                                                style={[
                                                    styles.quickActionBtn,
                                                    {
                                                        backgroundColor: primaryColor,
                                                        borderColor: primaryColor,
                                                    },
                                                ]}
                                            >
                                                <IconSymbol name="plus" size={14} color={backgroundColor} />
                                                <ThemedText
                                                    style={[styles.quickActionText, { color: backgroundColor }]}
                                                    numberOfLines={1}
                                                >
                                                    Record Payment
                                                </ThemedText>
                                            </Pressable>

                                            {canSchedule && (
                                                <Pressable
                                                    accessibilityRole="button"
                                                    disabled={savingAction}
                                                    onPress={() => void previewTerm(null)}
                                                    style={[styles.quickActionBtn, { borderColor }]}
                                                >
                                                    <IconSymbol name="calendar" size={14} color={textColor} />
                                                    <ThemedText style={styles.quickActionText} numberOfLines={1}>Renew</ThemedText>
                                                </Pressable>
                                            )}

                                            {(managedStatus === 'active' || managedStatus === 'paused') && (
                                                <Pressable
                                                    accessibilityRole="button"
                                                    disabled={savingAction}
                                                    onPress={() => void handleStatusUpdate(managedStatus === 'paused' ? 'active' : 'paused')}
                                                    style={[styles.quickActionBtn, { borderColor }]}
                                                >
                                                    <IconSymbol
                                                        name={managedStatus === 'paused' ? 'play.fill' : 'pause.fill'}
                                                        size={13}
                                                        color={textColor}
                                                    />
                                                    <ThemedText style={styles.quickActionText} numberOfLines={1}>
                                                        {managedStatus === 'paused' ? 'Resume' : 'Pause'}
                                                    </ThemedText>
                                                </Pressable>
                                            )}
                                        </View>

                                        {/* Membership Options */}
                                        {((canSchedule && alternativePlans.length > 0) || managedStatus !== 'cancelled') && (
                                            <View style={styles.manageGroup}>
                                                <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>Membership Options</ThemedText>
                                                <View style={[styles.groupedCard, { borderColor }]}>
                                                    {canSchedule && alternativePlans.length > 0 && (
                                                        <>
                                                            <Pressable
                                                                accessibilityRole="button"
                                                                accessibilityState={{ expanded: showPlanChoices }}
                                                                disabled={savingAction}
                                                                onPress={() => setShowPlanChoices(open => !open)}
                                                                style={styles.groupedRow}
                                                            >
                                                                <ThemedText style={styles.manageLabel}>Change Plan</ThemedText>
                                                                <IconSymbol name={showPlanChoices ? 'chevron.up' : 'chevron.down'} size={14} color={secondaryText} />
                                                            </Pressable>
                                                            {showPlanChoices && alternativePlans.map(plan => (
                                                                <Pressable
                                                                    key={plan.id}
                                                                    accessibilityRole="button"
                                                                    disabled={savingAction}
                                                                    onPress={() => void previewTerm(plan.id ?? null)}
                                                                    style={[styles.groupedRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: borderColor, backgroundColor: badgeBg }]}
                                                                >
                                                                    <View style={styles.manageIdentityText}>
                                                                        <ThemedText style={styles.manageLabel}>{plan.name}</ThemedText>
                                                                        <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                                            {formatPlanPrice(plan.price, plan.currency, plan.period)}
                                                                        </ThemedText>
                                                                    </View>
                                                                    <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                                                                </Pressable>
                                                            ))}
                                                        </>
                                                    )}

                                                    {(managedStatus === 'active' || managedStatus === 'paused') && (
                                                        <Pressable
                                                            accessibilityRole="button"
                                                            disabled={savingAction}
                                                            onPress={() => Alert.alert('Mark Subscription Expired', 'This ends the current subscription immediately.', [
                                                                { text: 'Keep', style: 'cancel' },
                                                                { text: 'Mark Expired', style: 'destructive', onPress: () => void handleStatusUpdate('expired') },
                                                            ])}
                                                            style={[
                                                                styles.groupedRow,
                                                                canSchedule && alternativePlans.length > 0
                                                                    ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: borderColor }
                                                                    : null,
                                                            ]}
                                                        >
                                                            <ThemedText style={styles.manageLabel}>Mark Expired</ThemedText>
                                                            <IconSymbol name="chevron.right" size={14} color={secondaryText} />
                                                        </Pressable>
                                                    )}

                                                    {managedStatus !== 'cancelled' && (
                                                        <Pressable
                                                            accessibilityRole="button"
                                                            disabled={savingAction}
                                                            onPress={() => {
                                                                closeManage();
                                                                onRemoveMember(managedMember.id, managedMember.user?.full_name || managedMember.user?.username || 'this subscriber');
                                                            }}
                                                            style={[
                                                                styles.groupedRow,
                                                                ((canSchedule && alternativePlans.length > 0) || managedStatus === 'active' || managedStatus === 'paused')
                                                                    ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: borderColor }
                                                                    : null,
                                                            ]}
                                                        >
                                                            <ThemedText style={[styles.manageLabel, { color: '#E14B4B' }]}>Remove Subscriber</ThemedText>
                                                            <IconSymbol name="trash" size={14} color="#E14B4B" />
                                                        </Pressable>
                                                    )}
                                                </View>
                                            </View>
                                        )}

                                        {/* Payment History */}
                                        <View style={styles.manageGroup}>
                                            <ThemedText style={[styles.fieldLabel, { color: secondaryText }]}>
                                                Payment History{memberPayments.length > 0 ? ` (${memberPayments.length})` : ''}
                                            </ThemedText>
                                            {loadingPayments ? (
                                                <ActivityIndicator size="small" color={primaryColor} />
                                            ) : paymentHistoryError ? (
                                                <Pressable
                                                    accessibilityRole="button"
                                                    onPress={() => void loadPaymentHistory(managedMember)}
                                                    style={[styles.manageRow, { borderColor }]}
                                                >
                                                    <ThemedText style={styles.manageDetail}>Couldn’t load payments. Tap to retry.</ThemedText>
                                                </Pressable>
                                            ) : memberPayments.length === 0 ? (
                                                <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>No payments logged yet.</ThemedText>
                                            ) : (
                                                <View style={[styles.groupedCard, { borderColor }]}>
                                                    {memberPayments.map((payment, idx) => {
                                                        const method = PAYMENT_METHODS.find(item => item.value === payment.payment_method)?.label;
                                                        const term = paymentTerms.find(item => item.id === payment.term_id);
                                                        return (
                                                            <View
                                                                key={payment.id}
                                                                style={[
                                                                    styles.groupedRow,
                                                                    idx > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: borderColor } : null,
                                                                ]}
                                                            >
                                                                <View style={styles.manageIdentityText}>
                                                                    <ThemedText style={styles.manageLabel}>
                                                                        {formatPlanPrice(payment.amount, payment.currency)}{method ? ` · ${method}` : ''}
                                                                    </ThemedText>
                                                                    {term?.plan_name && <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>{term.plan_name}</ThemedText>}
                                                                    {!!payment.notes && (
                                                                        <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>{payment.notes}</ThemedText>
                                                                    )}
                                                                </View>
                                                                <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                                    {formatShortDate(payment.paid_at)}
                                                                </ThemedText>
                                                            </View>
                                                        );
                                                    })}
                                                </View>
                                            )}
                                        </View>
                                    </>
                                ) : (
                                    <View style={[styles.subBox, { borderColor }]}>
                                        {paymentOptions.length === 1 ? (
                                            <View style={styles.manageBalanceRow}>
                                                <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                    Applying to {paymentOptions[0].name}
                                                </ThemedText>
                                                <ThemedText style={styles.manageDetail}>{paymentOptions[0].due} due</ThemedText>
                                            </View>
                                        ) : (
                                            <View style={styles.manageGroup}>
                                                {paymentOptions.map(option => {
                                                    const selected = option.id === paymentTermId;
                                                    return (
                                                        <Pressable
                                                            key={option.id ?? 'original'}
                                                            accessibilityRole="radio"
                                                            accessibilityState={{ checked: selected }}
                                                            disabled={savingAction}
                                                            onPress={() => {
                                                                if (selected) return;
                                                                setPaymentTermId(option.id);
                                                                setPayAmount('');
                                                                setPaymentSaved(false);
                                                            }}
                                                            style={[styles.manageRow, {
                                                                borderColor: selected ? primaryColor : borderColor,
                                                                backgroundColor: selected ? badgeBg : 'transparent',
                                                            }]}
                                                        >
                                                            <View style={styles.manageIdentityText}>
                                                                <ThemedText style={styles.manageLabel}>{option.name}</ThemedText>
                                                                <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                                    {option.label}{option.date ? ` · ${option.date}` : ''}
                                                                </ThemedText>
                                                            </View>
                                                            <ThemedText style={styles.manageDetail}>{option.due} due</ThemedText>
                                                            {selected && <IconSymbol name="checkmark" size={14} color={primaryColor} />}
                                                        </Pressable>
                                                    );
                                                })}
                                            </View>
                                        )}

                                        {paymentSaved && (
                                            <ThemedText accessibilityLiveRegion="polite" style={[styles.quickLabel, { color: textColor }]}>
                                                Payment recorded.
                                            </ThemedText>
                                        )}
                                        {dueCents > 0 && selectedPlan ? (<>
                                            <View style={styles.manageBalanceRow}>
                                                <ThemedText style={styles.quickLabel}>Amount received</ThemedText>
                                                <Pressable accessibilityRole="button" disabled={savingAction}
                                                    style={[styles.fullButton, { backgroundColor: badgeBg }]}
                                                    onPress={() => { Keyboard.dismiss(); setPaymentSaved(false); setPayAmount(String(dueCents / 100)); }}>
                                                    <ThemedText style={[styles.quickLabel, { color: primaryColor }]}>Use full balance</ThemedText>
                                                </Pressable>
                                            </View>
                                            <View style={[styles.moneyInput, { borderColor }]}>
                                                <ThemedText style={[styles.moneyValue, { color: secondaryText }]}>{selectedPlan.currency || '$'}</ThemedText>
                                                <TextInput
                                                    style={[styles.moneyValue, { flex: 1, color: textColor }]}
                                                    accessibilityLabel="Amount received"
                                                    editable={!savingAction}
                                                    placeholder="0.00"
                                                    placeholderTextColor={secondaryText}
                                                    keyboardType="decimal-pad"
                                                    value={payAmount}
                                                    onChangeText={value => { setPaymentSaved(false); setPayAmount(value); }}
                                                />
                                            </View>
                                            {!!payAmount && (
                                                <ThemedText accessibilityLiveRegion="polite" style={[styles.manageDetail, { color: amountValid ? secondaryText : '#C24132' }]}>
                                                    {amountValid ? 'Remaining after payment · ' + formatPlanPrice((dueCents - receivedCents) / 100, selectedPlan.currency)
                                                        : 'Enter a positive amount up to ' + selectedPlan.due + ' with up to two decimal places.'}
                                                </ThemedText>
                                            )}
                                            <ThemedText style={styles.quickLabel}>{amountValid && !payMethod ? 'Choose payment method' : 'Payment method'}</ThemedText>
                                            <View style={styles.chipWrap}>
                                                {PAYMENT_METHODS.map(pm => {
                                                    const sel = payMethod === pm.value;
                                                    return (
                                                        <Pressable
                                                            key={pm.value}
                                                            accessibilityRole="radio"
                                                            accessibilityState={{ checked: sel }}
                                                            disabled={savingAction}
                                                            onPress={() => { setPayMethod(pm.value); Keyboard.dismiss(); }}
                                                            style={[
                                                                styles.choiceChip, { minHeight: 44, justifyContent: 'center' },
                                                                {
                                                                    borderColor: sel ? primaryColor : border,
                                                                    backgroundColor: sel ? primaryColor : 'transparent',
                                                                },
                                                            ]}
                                                        >
                                                            <ThemedText style={{ fontSize: 12, fontWeight: '600', color: sel ? backgroundColor : textColor }}>
                                                                {pm.label}
                                                            </ThemedText>
                                                        </Pressable>
                                                    );
                                                })}
                                            </View>
                                            <TextInput
                                                style={[styles.input, { borderColor, color: textColor }]}
                                                accessibilityLabel="Payment note"
                                                editable={!savingAction}
                                                placeholder="Private note or receipt number (optional)"
                                                placeholderTextColor={secondaryText}
                                                value={payNotes}
                                                onChangeText={setPayNotes}
                                            />
                                            <Pressable
                                                style={[styles.primaryBtn, { backgroundColor: primaryColor, opacity: canRecord ? 1 : 0.45 }]}
                                                accessibilityRole="button"
                                                disabled={!canRecord}
                                                onPress={() => { Keyboard.dismiss(); void handleRecordPayment(); }}
                                            >
                                                <ThemedText style={[styles.primaryBtnText, { color: backgroundColor }]}>
                                                    {savingAction ? 'Saving…' : amountValid ? 'Record ' + formatPlanPrice(receivedCents / 100, selectedPlan.currency) : 'Record payment'}
                                                </ThemedText>
                                            </Pressable>
                                        </>) : (
                                            <ThemedText style={[styles.manageDetail, { color: secondaryText }]}>
                                                {selectedPlan ? 'No balance remaining for this plan.' : 'Select a plan to record a payment.'}
                                            </ThemedText>
                                        )}
                                    </View>
                                )}
                            </ScrollView>
                        </View>
                    )}
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    sectionCard: { borderRadius: 20, paddingVertical: 16, paddingHorizontal: 12, gap: 12 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titleWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    categoryTitle: { fontSize: 16, fontWeight: '700' },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 16,
        minHeight: 36,
    },
    addBtnText: { fontSize: 12.5, fontWeight: '700' },
    kpiRow: { flexDirection: 'row', gap: 8 },
    kpiBox: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 12,
        paddingVertical: 8,
        alignItems: 'center',
    },
    kpiNum: { fontSize: 19, fontWeight: '800' },
    kpiLabel: { fontSize: 13, fontWeight: '600' },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 10,
        height: 40,
    },
    searchInput: { flex: 1, fontSize: 13, padding: 0 },
    filterRow: { gap: 6, flexDirection: 'row', flexWrap: 'wrap' },
    filterChip: {
        minHeight: 44, justifyContent: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
    },
    filterText: { fontSize: 12, fontWeight: '600' },
    emptyNote: { fontSize: 13, fontStyle: 'italic' },
    memberList: { gap: 8 },
    memberTop: { flexDirection: 'row', gap: 8, alignItems: 'center' },
    quickPayment: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, gap: 6 },
    quickLabel: { fontSize: 14, fontWeight: '700' },
    memberRow: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 10,
        gap: 8,
    },
    memberMain: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
    memberMeta: { flex: 1, gap: 2 },
    memberNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    memberName: { fontSize: 14, fontWeight: '700', flexShrink: 1 },
    memberSub: { fontSize: 12 },
    miniPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
    miniPillText: { fontSize: 10.5, fontWeight: '700' },
    manageBtn: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 6,
        minHeight: 34,
        justifyContent: 'center',
    },
    manageBtnText: { fontSize: 12, fontWeight: '700' },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.72)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalCard: {
        width: '100%',
        maxWidth: 440,
        maxHeight: '88%',
        borderRadius: 20,
        borderWidth: 1,
        padding: 18,
        gap: 12,
    },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    modalTitle: { fontSize: 16, fontWeight: '800' },
    input: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 13.5,
    },
    userPickRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1,
        borderRadius: 12,
        padding: 10,
    },
    fieldLabel: { fontSize: 11.5, fontWeight: '700', textTransform: 'uppercase' },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    choiceChip: {
        paddingHorizontal: 11,
        paddingVertical: 7,
        borderRadius: 10,
        borderWidth: 1,
    },
    primaryBtn: {
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        minHeight: 44,
        justifyContent: 'center',
    },
    primaryBtnText: { fontSize: 14, fontWeight: '700' },
    manageOverlay: { padding: 0, justifyContent: 'flex-end' },
    manageSheet: {
        width: '100%', maxWidth: 480, maxHeight: '94%', flexShrink: 1,
        borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: StyleSheet.hairlineWidth,
    },
    manageHandle: {
        width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginTop: 10,
    },
    manageHeader: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
    },
    manageIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
    manageIdentityText: { flex: 1, minWidth: 0, gap: 2 },
    manageTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    manageSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statusBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
    statusBadgeText: { fontSize: 11, fontWeight: '700' },
    manageClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    manageTabs: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
    manageTab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2 },
    manageContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, gap: 16 },
    manageGroup: { gap: 8 },
    manageSummary: { borderRadius: 16, padding: 14, gap: 8 },
    manageBalanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    manageBalanceValue: { fontSize: 22, lineHeight: 28, fontWeight: '800' },
    manageMetaRow: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8,
    },
    quickActionRow: { flexDirection: 'row', gap: 8 },
    quickActionBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 10,
    },
    quickActionText: { fontSize: 13, fontWeight: '700' },
    groupedCard: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
    groupedRow: {
        minHeight: 46, paddingHorizontal: 14, paddingVertical: 10,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10,
    },
    manageHeading: { fontSize: 15, lineHeight: 20, fontWeight: '700' },
    manageDetail: { fontSize: 13, lineHeight: 18 },
    manageLabel: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
    manageRow: {
        minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8,
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10,
    },
    fullButton: { minHeight: 44, borderRadius: 10, paddingHorizontal: 10, justifyContent: 'center' },
    moneyInput: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 58 },
    moneyValue: { fontSize: 24, lineHeight: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
    subBox: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 14,
        gap: 10,
    },
});
