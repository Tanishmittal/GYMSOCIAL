import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { useMyFitnessPage } from '../useMyFitnessPage';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@/hooks/use-daily-water', () => ({ useDailyWater: () => ({ waterMl: 250 }) }));
jest.mock('@/hooks/use-local-day', () => ({ useLocalDay: () => '2026-12-18' }));
jest.mock('@/services/auth-context', () => ({ useAuth: () => ({ user: { id: 'user' } }) }));
jest.mock('@/services/fitness.service', () => ({ FitnessService: {
    getUserGoals: jest.fn(), getActivityHeatmap: jest.fn(),
} }));
jest.mock('@/services/nutrition.service', () => ({ NutritionService: { getDailyStats: jest.fn() } }));
jest.mock('@/services/profile.service', () => ({ ProfileService: { getMyFitnessProfile: jest.fn() } }));

let result;
let root;
function Probe() {
    const dashboard = useMyFitnessPage();
    React.useEffect(() => { result = dashboard; });
    return null;
}

beforeEach(async () => {
    jest.clearAllMocks();
    ProfileService.getMyFitnessProfile.mockResolvedValue({ data: { id: 'user' } });
    FitnessService.getActivityHeatmap.mockResolvedValue({ data: [] });
    FitnessService.getUserGoals.mockResolvedValue({ data: [{ id: 'goal' }] });
    NutritionService.getDailyStats.mockResolvedValue({ data: { calories: 650 } });
    root = createRoot();
    await act(async () => { root.render(<Probe />); });
});
afterEach(async () => { await act(async () => root.unmount()); });

test('failed sections recover independently without repeating profile or activity requests', async () => {
    NutritionService.getDailyStats.mockResolvedValueOnce({ error: 'offline' });
    FitnessService.getUserGoals.mockRejectedValueOnce(new Error('offline'));
    await act(async () => result.loadDashboardData());
    expect(result.nutritionReady).toBe(false);
    expect(result.nutritionError).toBe(true);
    expect(result.goalsError).toBe(true);
    await act(async () => result.refreshNutrition());
    expect(result.nutritionReady).toBe(true);
    expect(result.goalsError).toBe(true);
    await act(async () => result.refreshGoals());
    expect(result.goalsError).toBe(false);
    expect(result.goals).toEqual([{ id: 'goal' }]);
    expect(ProfileService.getMyFitnessProfile).toHaveBeenCalledTimes(1);
    expect(result.revision).toBe(1);
});

test('late dashboard responses cannot replace newer data', async () => {
    let finish;
    ProfileService.getMyFitnessProfile.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    let pending;
    await act(async () => { pending = result.loadDashboardData(); });
    await act(async () => result.loadDashboardData());
    await act(async () => { finish({ data: { id: 'stale' } }); await pending; });
    expect(result.profile.id).toBe('user');
    expect(result.revision).toBe(1);
});
