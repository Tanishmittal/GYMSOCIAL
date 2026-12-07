import type { GymMembership, MembershipStatus, PaymentMethod, PaymentStatus } from '@/types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Computes a membership end date ISO string from a start date and plan period.
 */
export function computeEndDateFromPeriod(startIso: string, period?: string | null): string {
    const start = new Date(startIso);
    const end = new Date(start.getTime());
    const p = (period || 'month').toLowerCase().trim();

    if (p.includes('year') || p.includes('annual')) {
        end.setFullYear(end.getFullYear() + 1);
    } else if (p.includes('quarter') || p.includes('3 month')) {
        end.setMonth(end.getMonth() + 3);
    } else if (p.includes('6 month') || p.includes('half')) {
        end.setMonth(end.getMonth() + 6);
    } else if (p.includes('week')) {
        end.setDate(end.getDate() + 7);
    } else if (p.includes('day') || p.includes('session') || p.includes('pass')) {
        end.setDate(end.getDate() + 1);
    } else {
        end.setMonth(end.getMonth() + 1);
    }
    return end.toISOString();
}

/**
 * Returns whole days remaining until endIso (negative if past due). Null if no end date.
 */
export function getDaysRemaining(endIso?: string | null): number | null {
    if (!endIso) return null;
    const end = new Date(endIso).getTime();
    if (Number.isNaN(end)) return null;
    return Math.ceil((end - Date.now()) / MS_PER_DAY);
}

/**
 * Checks whether an active membership is expiring within the given threshold (default 7 days).
 */
export function isExpiringSoon(membership: Pick<GymMembership, 'status' | 'end_date'>, withinDays = 7): boolean {
    if (membership.status !== 'active' || isPastEndDate(membership)) return false;
    const days = getDaysRemaining(membership.end_date);
    return days !== null && days >= 0 && days <= withinDays;
}

/**
 * Checks whether an active membership has passed its end_date.
 */
export function isPastEndDate(membership: Pick<GymMembership, 'status' | 'end_date'>): boolean {
    if (membership.status !== 'active') return false;
    if (!membership.end_date) return false;
    return new Date(membership.end_date).getTime() <= Date.now();
}

/**
 * Returns the effective status, treating past-due active memberships as 'expired'.
 */
export function getEffectiveMembershipStatus(membership: Pick<GymMembership, 'status' | 'end_date'>): MembershipStatus {
    if (isPastEndDate(membership)) return 'expired';
    return membership.status;
}

export function getMembershipBalance(member: Pick<GymMembership, 'billed_amount' | 'plan_price' | 'amount_paid'>): number {
    return Math.max(0, Math.round(((member.billed_amount ?? member.plan_price ?? 0) - (member.amount_paid ?? 0)) * 100) / 100);
}

export function hasMembershipBalanceDue(member: GymMembership): boolean {
    return getMembershipBalance(member) > 0
        || (member.earlier_base_balance?.amount ?? 0) > 0
        || [member.upcoming_term, ...(member.earlier_terms ?? [])].some(term => term && term.price > term.amount_paid);
}

export function formatShortDate(iso?: string | null, timeZone?: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone });
}

export function formatMembershipEnd(iso?: string | null, timeZone?: string): string {
    if (!iso || !Number.isFinite(Date.parse(iso))) return '—';
    return formatShortDate(new Date(Date.parse(iso) - 1).toISOString(), timeZone);
}

export function formatPlanPrice(price?: number | null, currency?: string | null, period?: string | null): string {
    if (price === null || price === undefined) return 'Custom';
    const cur = currency || '$';
    const base = `${cur}${Number.isInteger(price) ? price : price.toFixed(2)}`;
    return period ? `${base} / ${period}` : base;
}

export function getStatusLabel(status: MembershipStatus): string {
    switch (status) {
        case 'active':
            return 'Active';
        case 'pending':
            return 'Pending';
        case 'paused':
            return 'Paused';
        case 'expired':
            return 'Expired';
        case 'rejected':
            return 'Declined';
        case 'cancelled':
            return 'Cancelled';
        default:
            return status;
    }
}

export function getPaymentStatusLabel(status?: PaymentStatus | null): string {
    switch (status) {
        case 'paid':
            return 'Paid';
        case 'partial':
            return 'Partial';
        case 'overdue':
            return 'Overdue';
        case 'unpaid':
        default:
            return 'Unpaid';
    }
}

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
    { value: 'cash', label: 'Cash' },
    { value: 'upi', label: 'UPI' },
    { value: 'card', label: 'Card' },
    { value: 'bank_transfer', label: 'Bank' },
    { value: 'other', label: 'Other' },
];
