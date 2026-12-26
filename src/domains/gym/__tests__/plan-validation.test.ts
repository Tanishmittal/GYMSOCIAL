import { validatePlan } from '../plan-validation';

test('a plan needs a name and an explicit price', () => {
    expect(validatePlan('   ', '25').error).toMatch(/name/);
    expect(validatePlan('Day', '  ').error).toMatch(/price/);
});

test.each(['-10', '10.999', '10abc', '1e5', 'NaN', '1.2.3', '1,500', '99999999999999999'])('rejects invalid price %s', input => {
    expect(validatePlan('Day', input).error).toBeTruthy();
});

test.each(['0', '49.99', ' 500 '])('accepts explicit price %s', input => {
    expect(validatePlan('Day', input)).toEqual({ price: Number(input) });
});
