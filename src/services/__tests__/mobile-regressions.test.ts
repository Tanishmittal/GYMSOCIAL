import { openAuthSessionAsync } from 'expo-web-browser';
import { estimateMaxLbs } from '@/utils/strength';
import { FitnessService } from '../fitness.service';
import { EventService } from '../event.service';
import { localDateKey, localDayBounds } from '@/utils/date';
import { AuthService } from '../auth.service';
import { supabase } from '../client';
import { NutritionService } from '../nutrition.service';

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('../client', () => ({
    supabase: { from: jest.fn(), auth: { onAuthStateChange: jest.fn(), signInWithOAuth: jest.fn(), setSession: jest.fn() } },
}));

const day = '2026-12-17';
const add = () => NutritionService.updateWaterIntake('user', day, 250);
const row = (water_intake: number) => ({ data: { id: 'row', water_intake }, error: null });
const offline = { data: null, error: new Error('offline') };
const missing = { data: null, error: null };

function mockQuery() {
    const query = {
        select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
        insert: jest.fn().mockReturnThis(), update: jest.fn().mockReturnThis(),
        order: jest.fn().mockReturnThis(), gte: jest.fn().mockReturnThis(),
        lt: jest.fn().mockReturnThis(), maybeSingle: jest.fn(), single: jest.fn(),
    };
    jest.mocked(supabase.from).mockReturnValue(query as any);
    return query;
}

test('a failed metrics read stops all writes', async () => {
    const q = mockQuery();
    q.maybeSingle.mockResolvedValue(offline);
    expect((await add()).error).toBe(offline.error);
    expect(q.insert).not.toHaveBeenCalled();
    expect(q.update).not.toHaveBeenCalled();
});

test('two fast taps serialize reads and update only water', async () => {
    const q = mockQuery();
    let total = 1000;
    let pending: number | undefined;
    q.update.mockImplementation(({ water_intake }) => {
        pending = water_intake;
        return q;
    });
    q.maybeSingle.mockImplementation(async () => {
        total = pending ?? total;
        pending = undefined;
        return row(total);
    });
    await Promise.all([add(), add()]);
    expect(q.update.mock.calls).toEqual([[{ water_intake: 1250 }], [{ water_intake: 1500 }]]);
    expect(total).toBe(1500);
});

test('a changed row retries against the latest water value', async () => {
    const q = mockQuery();
    q.maybeSingle.mockResolvedValueOnce(row(1000)).mockResolvedValueOnce(missing)
        .mockResolvedValueOnce(row(1500)).mockResolvedValueOnce(row(1750));
    await add();
    expect(q.eq).toHaveBeenCalledWith('water_intake', 1000);
    expect(q.update).toHaveBeenLastCalledWith({ water_intake: 1750 });
});

test('a concurrent first entry is preserved after a unique conflict', async () => {
    const q = mockQuery();
    q.maybeSingle.mockResolvedValueOnce(missing).mockResolvedValueOnce(row(250)).mockResolvedValueOnce(row(500));
    q.single.mockResolvedValue({ data: null, error: { code: '23505' } });
    await add();
    expect(q.insert).toHaveBeenCalledWith({ user_id: 'user', log_date: day, water_intake: 250 });
    expect(q.update).toHaveBeenCalledWith({ water_intake: 500 });
});

test('failed saves report an error and subsequent taps still work', async () => {
    const q = mockQuery();
    q.maybeSingle.mockResolvedValueOnce(row(100)).mockResolvedValueOnce(offline)
        .mockResolvedValueOnce(row(100)).mockResolvedValueOnce(row(0));
    expect((await add()).error).toBe(offline.error);
    await NutritionService.updateWaterIntake('user', day, -250);
    expect(q.update).toHaveBeenLastCalledWith({ water_intake: 0 });
});

test('profile lookup distinguishes errors, absent profiles and complete profiles', async () => {
    const q = mockQuery();
    q.maybeSingle.mockResolvedValueOnce(offline).mockResolvedValueOnce(missing)
        .mockResolvedValueOnce({ data: { username: 'name', full_name: 'Full Name' }, error: null });
    await expect(AuthService.isProfileComplete('user')).rejects.toBe(offline.error);
    await expect(AuthService.isProfileComplete('user')).resolves.toBe(false);
    await expect(AuthService.isProfileComplete('user')).resolves.toBe(true);
});

test('daily meals span local midnight up to the next midnight exclusively', async () => {
    const q = mockQuery();
    expect(localDateKey(new Date(2026, 11, 17, 4))).toBe(day);
    await NutritionService.getDailyLogs('user', day);
    expect(q.gte).toHaveBeenCalledWith('logged_at', new Date(2026, 11, 17).toISOString());
    expect(q.lt).toHaveBeenCalledWith('logged_at', new Date(2026, 11, 18).toISOString());
    expect(localDayBounds('2026-03-08').end).toBe(new Date(2026, 2, 9).toISOString());
});

test('Arena reads the aggregate value for each event and challenge', async () => {
    const counts = [0, 12, 30];
    const data = counts.map(count => ({ participants: [{ count }], attendee_count: [{ count }] }));
    jest.mocked(supabase.from).mockReturnValue({
        select: jest.fn().mockReturnThis(), order: jest.fn().mockReturnThis(),
        gte: jest.fn().mockReturnThis(), limit: async () => ({ data, error: null }),
    } as any);
    expect((await EventService.getEvents()).data?.map(e => e.attendeeCount)).toEqual(counts);
    expect((await FitnessService.getChallenges()).data?.map(c => c.participants)).toEqual(counts);
});

test('one rep uses the actual load and additional reps increase the estimate', () => {
    expect(estimateMaxLbs(100, 1)).toBe(220);
    expect(estimateMaxLbs(100, 5)).toBe(257);
    expect(estimateMaxLbs(100, 0)).toBe(0);
});

test.each(['google', 'apple'] as const)('native %s opens the provider and accepts the app callback', async provider => {
    const url = 'https://example.org/authorize';
    jest.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({ data: { provider, url }, error: null });
    jest.mocked(openAuthSessionAsync).mockResolvedValue({
        type: 'success', url: 'gymsocial://auth/callback#access_token=access&refresh_token=refresh',
    } as any);
    jest.mocked(supabase.auth.setSession).mockResolvedValue({ error: null } as any);
    await AuthService.signInWithProvider(provider);
    expect(openAuthSessionAsync).toHaveBeenCalledWith(url, 'gymsocial://auth/callback');
    expect(supabase.auth.setSession).toHaveBeenCalledWith({ access_token: 'access', refresh_token: 'refresh' });
});

test('a cancelled provider session never writes credentials', async () => {
    jest.clearAllMocks();
    jest.mocked(supabase.auth.signInWithOAuth).mockResolvedValue({
        data: { provider: 'apple', url: 'https://example.org' }, error: null,
    });
    jest.mocked(openAuthSessionAsync).mockResolvedValue({ type: 'cancel' } as any);
    await AuthService.signInWithProvider('apple');
    expect(supabase.auth.setSession).not.toHaveBeenCalled();
});

test('deletion requires a confirmed meal id', async () => {
    const single = jest.fn().mockResolvedValue(offline);
    jest.mocked(supabase.from).mockReturnValue({
        delete: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(), single,
    } as any);
    expect((await NutritionService.deleteMeal('meal')).error).toBe(offline.error);
    expect(single).toHaveBeenCalled();
});
