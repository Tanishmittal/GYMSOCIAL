import { formatMembershipEnd, getEffectiveMembershipStatus, getMembershipBalance, isExpiringSoon } from '../membership';

describe('membership status and balance', () => {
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
