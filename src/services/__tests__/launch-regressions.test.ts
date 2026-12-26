import { supabase } from '../client';
import { GymService } from '../gym.service';
import { ProfileService } from '../profile.service';

jest.mock('../client', () => ({ supabase: { rpc: jest.fn(), from: jest.fn(), auth: { getUser: jest.fn() } } }));
beforeEach(() => jest.resetAllMocks());

test.each([null, 'renewal'])('records the displayed balance and term %s with a stable retry key', async termId => {
    const rpc = supabase.rpc as jest.Mock;
    rpc.mockResolvedValueOnce({ error: new Error('timeout') }).mockResolvedValueOnce({ error: null });
    const payment = {
        termId, amount: 25, paymentMethod: 'cash' as const, notes: ' receipt ',
        expectedBalance: 75, currency: '₹', requestKey: 'receipt-1',
    };
    expect((await GymService.recordPayment('membership', payment)).error).toBeTruthy();
    expect((await GymService.recordPayment('membership', payment)).error).toBeNull();
    expect(rpc.mock.calls[0]).toEqual(['record_gym_payment', {
        p_term_id: termId, p_amount: 25, p_payment_method: 'cash', p_notes: 'receipt',
        p_membership_id: 'membership', p_expected_balance: 75, p_currency: '₹', p_request_key: 'receipt-1',
    }]);
    expect(rpc.mock.calls[1]).toEqual(rpc.mock.calls[0]);
});

test('a rejected publish is a failure, with plans and amenities sent in the same transaction', async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({ data: { user: { id: 'owner' } } });
    const error = new Error('plan failed');
    (supabase.rpc as jest.Mock).mockResolvedValue({ data: null, error });
    const result = await GymService.createGym({
        name: 'Test', location: 'City', about: '', contactPhone: '', contactEmail: '',
        website: '', instagram: '', facebook: '', logoUrl: '', headerUrl: '', gallery: [],
        amenities: ['Shower'], equipment: [], classes: [], trainers: [], events: [], faqs: [],
        pricing: [{ name: 'Yearly', price: '100', currency: '₹', period: 'year', features: ['Pool'] }],
    });
    expect(result.error).toBe(error);
    expect(supabase.from).not.toHaveBeenCalled();
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(supabase.rpc).toHaveBeenCalledWith('publish_gym', expect.objectContaining({
        p_amenities: ['Shower'],
        p_plans: [{ name: 'Yearly', price: 100, features: { currency: '₹', period: 'year', features: ['Pool'] } }],
    }));
});

test('public profile reads omit private columns and fitness data cannot cross account boundaries', async () => {
    const select = jest.fn().mockReturnThis();
    (supabase.from as jest.Mock).mockReturnValue({
        select, eq: jest.fn().mockReturnThis(),
        single: async () => ({ data: { id: 'other', full_name: 'Friend', dob: '1990-01-01', weight: 70 } }),
    });
    const { data } = await ProfileService.getProfile('other');
    expect(data.name).toBe('Friend');
    expect(data).not.toHaveProperty('dob');
    expect(data).not.toHaveProperty('weight');
    expect(select.mock.calls[0][0]).not.toMatch(/\*|dob|age\b|weight|height|fitness_goal/);
    expect(supabase.rpc).not.toHaveBeenCalled();
    (supabase.rpc as jest.Mock).mockResolvedValue({ data: { id: 'me', weight: 85 } });
    expect((await ProfileService.getMyFitnessProfile('other')).data).toBeNull();
});
