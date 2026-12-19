import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { useActivityLog } from '../use-activity-log';

jest.mock('@/services/fitness.service', () => ({ FitnessService: {
    getActivityWorkouts: jest.fn(), getBodyWeightHistory: jest.fn(), getWorkoutStats: jest.fn(),
} }));
jest.mock('@/services/nutrition.service', () => ({ NutritionService: {
    getNutritionLogsRange: jest.fn(), getMetricsRange: jest.fn(),
} }));
jest.mock('@/services/profile.service', () => ({ ProfileService: { getUserPRs: jest.fn() } }));

const today = '2026-12-18';
let root;
let result;
function Probe({ user, day, filter, water, page }) {
    const log = useActivityLog(user, today, '1', day, filter, 'black', water, page);
    React.useEffect(() => { result = log; }, [log]);
    return null;
}

async function show(filter, day = today, user = 'u', water) {
    await act(async () => { root.render(<Probe user={user} day={day} filter={filter} water={water} />); });
}

beforeEach(() => {
    root = createRoot();
    for (const fn of Object.values({ ...FitnessService, ...NutritionService, ...ProfileService })) {
        fn.mockReset().mockResolvedValue({ data: [] });
    }
});
afterEach(async () => {
    await act(async () => root.unmount());
});

test('switching days and categories reuses the week and lazy totals', async () => {
    await show('all');
    await show('water', '2026-12-17');
    await show('nutrition');
    expect(result.loading).toBe(false);
    expect(FitnessService.getWorkoutStats).not.toHaveBeenCalled();
    expect(NutritionService.getNutritionLogsRange).toHaveBeenCalledTimes(1);
    await show('pr');
    await show('all', '');
    await show('pr');
    await show('water', '');
    for (const fn of Object.values({ ...FitnessService, ...NutritionService, ...ProfileService })) {
        expect(fn).toHaveBeenCalledTimes(1);
    }
});

test('no user stops loading, statistics errors leave the feed usable, retry only requests totals', async () => {
    await show('all', today, null);
    expect(result.loading).toBe(false);
    expect(FitnessService.getActivityWorkouts).not.toHaveBeenCalled();
    FitnessService.getWorkoutStats.mockRejectedValueOnce(new Error('offline'));
    await show('pr');
    expect(result.statsFailed).toBe(true);
    expect(result.error).toBeNull();
    await act(async () => result.retryStats());
    expect(result.statsFailed).toBe(false);
    expect(FitnessService.getActivityWorkouts).toHaveBeenCalledTimes(1);
});

test('late responses cannot overwrite another account', async () => {
    let finish;
    FitnessService.getActivityWorkouts.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    await show('all');
    await show('all', today, 'second');
    await act(async () => finish({ data: [{ id: 'old', created_at: today + 'T12:00:00' }] }));
    expect(result.filteredActivities).toEqual([]);
    expect(result.loading).toBe(false);
});

test('confirmed water replaces cached totals without reloading activity', async () => {
    NutritionService.getMetricsRange.mockResolvedValue({ data: [{ log_date: today, water_intake: 500 }] });
    await show('water');
    expect(result.filteredActivities[0].title).toContain('500 ml');
    await show('water', today, 'u', 250);
    expect(result.filteredActivities).toHaveLength(1);
    expect(result.trendData.water[6].waterMl).toBe(250);
    await show('water', '', 'u', 250);
    expect(result.filteredActivities[0].title).toContain('250 ml');
    await show('water', today, 'u', 0);
    expect(result.filteredActivities).toEqual([]);
    expect(result.trendData.water).toEqual([]);
    expect(NutritionService.getMetricsRange).toHaveBeenCalledTimes(1);
    expect(FitnessService.getActivityWorkouts).toHaveBeenCalledTimes(1);
});

test('older history excludes current hydration and out-of-period weights', async () => {
    FitnessService.getBodyWeightHistory.mockResolvedValue({ data: [
        { id: 'older', logged_at: '2026-11-20T12:00:00', weight_kg: 80 },
        { id: 'newer', logged_at: '2026-11-21T12:00:00', weight_kg: 81 },
    ] });
    await act(async () => { root.render(<Probe user="u" day="" filter="all" water={500} page={1} />); });
    expect(NutritionService.getMetricsRange).toHaveBeenCalledWith('u', '2026-10-24', '2026-11-20');
    expect(result.filteredActivities.map(item => item.id)).toEqual(['older']);
});

test('a failed nutrition request leaves workouts available and can be retried', async () => {
    NutritionService.getNutritionLogsRange.mockRejectedValueOnce(new Error('offline'));
    FitnessService.getActivityWorkouts.mockResolvedValue({ data: [{ id: 'run', created_at: today + 'T12:00:00' }] });
    await show('all');
    expect(result.missing).toEqual(['nutrition']);
    expect(result.filteredActivities.map(item => item.id)).toEqual(['run']);
    await show('nutrition');
    expect(result.error).toBeTruthy();
    await act(async () => result.refresh());
    expect(result.missing).toEqual([]);
});
