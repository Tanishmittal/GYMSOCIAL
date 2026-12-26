import { formatMembershipEnd, formatPlanPrice, getEffectiveMembershipStatus, getMembershipBalance, isExpiringSoon } from '../membership';
import { DEFAULT_PLAN_CURRENCY, PLAN_CURRENCIES } from '../../domains/gym/plan-currency';

describe('membership status and balance', () => {
    it('defaults new plans to rupees without relabelling legacy payments', () => {
        expect(formatPlanPrice(250, DEFAULT_PLAN_CURRENCY)).toBe('₹250');
        expect(PLAN_CURRENCIES).toContain('$');
        expect(formatPlanPrice(25, '$')).toBe('$25');
        expect(formatPlanPrice(25, null)).toBe('$25');
    });

    it('changes from expiring to expired exactly at the end of the term', () => {
        const member = { status: 'active' as const, end_date: '2027-01-19T18:30:00.000Z' };
        const end = Date.parse(member.end_date);
        const clock = jest.spyOn(Date, 'now').mockReturnValue(end - 1000);
        try {
            expect(isExpiringSoon(member)).toBe(true);
            clock.mockReturnValue(end);
            expect(getEffectiveMembershipStatus(member)).toBe('expired');
            expect(isExpiringSoon(member)).toBe(false);
        } finally {
            clock.mockRestore();
        }
    });
    it('keeps a renewal balance due even when payments exceed the price of one term', () => {
        expect(getMembershipBalance({ billed_amount: 3000, plan_price: 1500, amount_paid: 2000 })).toBe(1000);
    });

    it('uses the plan price for a membership without billing history', () => {
        expect(getMembershipBalance({ plan_price: 1500, amount_paid: 500 })).toBe(1000);
    });

    it('expires a membership as soon as the end time passes', () => {
        const membership = { status: 'active' as const, end_date: new Date(Date.now() - 60_000).toISOString() };
        expect(getEffectiveMembershipStatus(membership)).toBe('expired');
        expect(isExpiringSoon(membership)).toBe(false);
    });

    it('displays the last valid day in the gym time zone', () => {
        const nextLocalMidnight = '2027-06-30T18:30:00.000Z';
        expect(formatMembershipEnd(nextLocalMidnight, 'Asia/Kolkata')).toBe(
            new Date('2027-06-30T12:00:00.000Z').toLocaleDateString(undefined, {
                day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
            })
        );
    });
});
