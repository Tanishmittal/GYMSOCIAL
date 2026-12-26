import { getPlanFeatures, parsePlanPerks } from '../plan-features';

test('blank benefits stay empty after saving, reading and editing', () => {
    const features = parsePlanPerks('  \n \r\n');
    expect(features).toEqual([]);
    const stored = JSON.stringify({ period: 'month', currency: '₹', features });
    expect(getPlanFeatures({ features: stored })).toEqual([]);
    expect(getPlanFeatures({ features })).toEqual([]);
});

test('plan names and billing intervals never imply amenities', () => {
    for (const title of ['Day Pass', 'Class', 'Annual VIP']) {
        for (const features of [undefined, null, 'day', 'session', 'month', '[]', ['  ']]) {
            const plan = { title, features };
            expect(getPlanFeatures(plan)).toEqual([]);
        }
    }
});

test('owner-entered perks and legacy lists are preserved', () => {
    const features = parsePlanPerks(' Pool, weekdays only \r\n\n Parking ');
    expect(features).toEqual(['Pool, weekdays only', 'Parking']);
    expect(getPlanFeatures({ features: JSON.stringify({ features }) })).toEqual(features);
    expect(getPlanFeatures({ features: 'Pool, Parking' })).toEqual(['Pool', 'Parking']);
    expect(getPlanFeatures({ features: [' Sauna ', null, ''] })).toEqual(['Sauna']);
});
