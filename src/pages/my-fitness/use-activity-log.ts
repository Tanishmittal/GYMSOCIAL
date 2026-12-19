import { FitnessService } from '@/services/fitness.service';
import { NutritionService } from '@/services/nutrition.service';
import { ProfileService } from '@/services/profile.service';
import { localDayBounds } from '@/utils/date';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityData, ActivityFilterCategory, buildActivity, filterActivity, historyPeriod } from './activity-data';

async function loadPeriod(userId: string, day: string, page: number): Promise<ActivityData & { missing: string[] }> {
    const { start, end } = historyPeriod(day, page);
    const from = localDayBounds(start).start;
    const until = localDayBounds(end).end;
    const results = await Promise.allSettled([
        FitnessService.getActivityWorkouts(userId, from, until),
        FitnessService.getBodyWeightHistory(userId, { from, until }),
        ProfileService.getUserPRs(userId, { from, until }),
        NutritionService.getNutritionLogsRange(userId, from, until),
        NutritionService.getMetricsRange(userId, start, end),
    ]);
    const categories = ['workout', 'weight', 'pr', 'nutrition', 'water'];
    const missing = categories.filter((_, i) => {
        const result = results[i];
        return result.status === 'rejected' || result.value.error;
    });
    function rows<T>(result: PromiseSettledResult<{ data?: T[] | null } | { error: unknown }>) {
        return result.status === 'fulfilled' && 'data' in result.value ? result.value.data ?? [] : [];
    }
    return {
        missing, workouts: rows(results[0]), weights: rows(results[1]), records: rows(results[2]),
        meals: rows(results[3]), metrics: rows(results[4]),
    };
}

// Each loader owns one result for the lifetime of the current dashboard snapshot.
// A new user, local day, dashboard revision or explicit refresh invalidates it.
function useActivityResource<T>(load: () => Promise<T>, enabled: boolean, key: object) {
    const pending = useRef<{ key: object; request: Promise<T> } | null>(null);
    const [result, setResult] = useState<{ key: object; data?: T; failed: boolean }>();
    const current = result?.key === key ? result : undefined;
    useEffect(() => {
        if (!enabled || current) return;
        let active = true;
        if (pending.current?.key !== key) pending.current = { key, request: load() };
        pending.current.request.then(
            data => { if (active) setResult({ key, data, failed: false }); },
            () => { if (active) setResult({ key, failed: true }); },
        );
        return () => { active = false; };
    }, [load, enabled, current, key]);
    return { data: current?.data, loading: enabled && !current, failed: current?.failed };
}

export function useActivityLog(userId: string | undefined, day: string, revision: string,
    selectedDay: string, filter: ActivityFilterCategory, color: string, waterMl?: number, page = 0) {
    const [refreshId, setRefreshId] = useState(0);
    const [statsRetry, setStatsRetry] = useState(0);
    const scope = useMemo(() => ({ userId: userId ?? '', day, revision, refreshId }), [userId, day, revision, refreshId]);
    const period = useMemo(() => ({ scope, page }), [scope, page]);
    const loadDays = useCallback(() => loadPeriod(scope.userId, scope.day, page), [scope, page]);
    const activity = useActivityResource(loadDays, !!userId, period);
    const statsKey = useMemo(() => ({ scope, statsRetry }), [scope, statsRetry]);
    const stats = useActivityResource(FitnessService.getWorkoutStats, !!userId && filter === 'pr', statsKey);
    const snapshot = useMemo(() => {
        if (!activity.data) return;
        const { start, end } = historyPeriod(day, page);
        const data = buildActivity(activity.data, end, color, page === 0 ? waterMl : undefined);
        const from = Date.parse(localDayBounds(start).start);
        const until = Date.parse(localDayBounds(end).end);
        data.activities = data.activities.filter(item => {
            const timestamp = Date.parse(item.timestamp);
            return timestamp >= from && timestamp < until;
        });
        return data;
    }, [activity.data, day, page, color, waterMl]);
    const missing = activity.data?.missing ?? [];
    const error = !userId ? 'Sign in to see your activity.' :
        activity.failed || missing.includes(filter) || missing.length === 5 ? 'Could not load activity.' : null;
    return {
        missing, error, loading: !error && activity.loading,
        filteredActivities: filterActivity(snapshot?.activities ?? [], filter, selectedDay),
        trendData: snapshot?.trends, workoutStats: stats.data, statsFailed: stats.failed,
        retryStats: () => setStatsRetry(n => n + 1), refresh: () => setRefreshId(n => n + 1),
    };
}
