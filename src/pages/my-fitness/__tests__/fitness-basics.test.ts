import { parseFitnessBasics } from '../fitness-basics';

describe('parseFitnessBasics', () => {
    it('rejects zeroes even when every field contains text', () => {
        expect(parseFitnessBasics('0', '0', '0')).toEqual({ age: null, height: null, weight: null });
    });

    it('preserves decimal measurements, including comma separators', () => {
        expect(parseFitnessBasics('25', '175.5', '72,5')).toEqual({ age: 25, height: 175.5, weight: 72.5 });
    });

    it('rejects partial numbers and ages outside the onboarding range', () => {
        expect(parseFitnessBasics('12', '175cm', '-72')).toEqual({ age: null, height: null, weight: null });
        expect(parseFitnessBasics('121', 'Infinity', '72kg')).toEqual({ age: null, height: null, weight: null });
    });
});
