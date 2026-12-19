import { expect, jest, test } from '@jest/globals';
import { repeatedSets } from '@/hooks/use-workout-save';
import { FitnessService } from '@/services/fitness.service';
import { supabase } from '@/services/client';

jest.mock('@/services/client', () => ({ supabase: { from: jest.fn() } }));

test('repeated and individually edited sets preserve order and convert pounds', () => {
    const row = { sets: '2', reps: '10', weight: '100', extra: [{ weight: '120', reps: '8' }] };
    expect(repeatedSets(row, 'lbs')).toEqual([
        { reps: 10, weight: 45.359237 }, { reps: 10, weight: 45.359237 }, { reps: 8, weight: 54.4310844 },
    ]);
    expect(() => repeatedSets({ ...row, extra: [{ weight: '', reps: '4' }] }, 'kg')).toThrow();
    expect(() => repeatedSets({ ...row, sets: '1000' }, 'kg')).toThrow();
});

test('a concurrent goal write retries against the longer history', async () => {
    const goal = { start_value: 90, target_value: 80, current_value: 90, history: [] };
    const other = { date: '2026-12-17', value: 85 };
    const query = {
        eq: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(), is: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValueOnce({ data: goal })
            .mockResolvedValue({ data: { ...goal, history: [other] } }),
        maybeSingle: jest.fn().mockResolvedValueOnce({ data: null }).mockResolvedValue({ data: goal, error: null }),
    };
    supabase.from.mockReturnValue(query);
    expect((await FitnessService.updateGoalProgress('id', 80)).error).toBeNull();
    expect(query.is).toHaveBeenLastCalledWith('history->1', null);
    expect(query.update).toHaveBeenLastCalledWith(expect.objectContaining({
        is_completed: true, history: [other, expect.objectContaining({ value: 80 })],
    }));
    expect((await FitnessService.updateGoalProgress('id', -1)).error).toBeTruthy();
});

test('strength sync never lowers a newer best', async () => {
    const query = {
        eq: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: { current_value: 110, start_value: 80, target_value: 120 } }),
        update: jest.fn(),
    };
    supabase.from.mockReturnValue(query);
    await FitnessService.updateGoalProgress('id', 100, true);
    expect(query.update).not.toHaveBeenCalled();
});

test('a 135 lb lift completes a linked goal despite a renamed exercise', async () => {
    const [{ weight }] = repeatedSets({ weight: '135', reps: '1', sets: '1' }, 'lbs');
    const goal = { id: 'goal', exercise_id: 'lift', exercise_name: 'Old name', unit: 'lbs', current_value: 120 };
    const query = { select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(), data: [goal] };
    supabase.from.mockReturnValue(query);
    const update = jest.spyOn(FitnessService, 'updateGoalProgress').mockResolvedValue({ error: null });
    try {
        await FitnessService.syncStrengthGoals('user', new Map(), new Map([['lift', weight]]));
        expect(update).toHaveBeenCalledWith('goal', 135, true);
    } finally {
        update.mockRestore();
    }
});
