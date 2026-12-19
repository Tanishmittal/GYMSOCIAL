import type { IconSymbolName } from '@/elements/icon-symbol';
import type { MealLog } from '@/services/nutrition.service';
import type { UserPR } from '@/types';
import { localDateKey } from '@/utils/date';
import { durationLabel } from '@/utils/fitness-progress';

export type ActivityFilterCategory = 'all' | 'workout' | 'nutrition' | 'water' | 'weight' | 'pr';

export interface ActivityItem {
    id: string;
    type: Exclude<ActivityFilterCategory, 'all'>;
    title: string;
    subtitle: string;
    detail?: string;
    timestamp: string;
    dateLabel: string;
    icon: IconSymbolName;
    badgeColor: string;
}

interface Workout {
    id: string;
    title?: string;
    ended_at?: string;
    started_at?: string;
    created_at: string;
    duration?: string;
    calories_burned?: number;
    exercises?: { sets?: { weight: number; reps: number }[] }[];
}

export interface FoodAndWater {
    meals: MealLog[];
    metrics: { log_date: string; water_intake: number }[];
}

export interface ActivityData extends FoodAndWater {
    workouts: Workout[];
    weights: { id: string; logged_at: string; weight_kg: number }[];
    records: UserPR[];
}

export function historyPeriod(day: string, page: number) {
    const end = new Date(day + 'T12:00:00');
    end.setDate(end.getDate() - 28 * page);
    const start = new Date(end);
    start.setDate(start.getDate() - 27);
    return { start: localDateKey(start), end: localDateKey(end) };
}

export function weekEnding(day: string) {
    const end = new Date(day + 'T12:00:00');
    return Array.from({ length: 7 }, (_, index) => {
        const d = new Date(end);
        d.setDate(end.getDate() - 6 + index);
        return { dateIso: localDateKey(d), dateLabel: d.toLocaleDateString('en-US', { weekday: 'short' }) };
    });
}

export function chartX(index: number, count: number, width: number, padding = 30) {
    return count <= 1 ? width / 2 : padding + index * (width - padding * 2) / (count - 1);
}

function dateLabel(timestamp: string, time = false) {
    return new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
}

export function buildActivity(data: ActivityData, day: string, primary: string, waterMl?: number) {
    const week = weekEnding(day);
    const activities: ActivityItem[] = [];
    const counts = new Map<string, number>();
    const prs = data.records.flatMap(pr => {
        const timestamp = pr.created_at;
        if (!timestamp || !Number.isFinite(Date.parse(timestamp))) return [];
        if (pr.sessionId) counts.set(pr.sessionId, (counts.get(pr.sessionId) ?? 0) + 1);
        const value = pr.value + ' ' + pr.unit;
        activities.push({
            id: pr.id, type: 'pr', title: pr.exercise, subtitle: 'Personal best · ' + value,
            timestamp, dateLabel: dateLabel(timestamp, true), icon: 'medal.fill', badgeColor: '#FDB022',
        });
        return [{ timestamp, dateLabel: dateLabel(timestamp), exercise: pr.exercise, value }];
    }).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

    const workouts = data.workouts.map(w => {
        const timestamp = w.ended_at || w.started_at || w.created_at;
        const sets = w.exercises?.flatMap(ex => ex.sets ?? []) ?? [];
        const volume = sets.reduce((sum, set) => sum + (set.weight || 0) * (set.reps || 0), 0);
        const count = counts.get(w.id) ?? 0;
        activities.push({
            id: w.id, type: 'workout', title: w.title || 'Workout Session',
            subtitle: !sets.length ? durationLabel(w.duration) : [String(w.exercises?.length ?? 0) + ' exercises', durationLabel(w.duration), sets.length + ' sets'].join(' • '),
            detail: [
                w.calories_burned ? 'Estimated ' + w.calories_burned + ' kcal' : '',
                count ? count + (count === 1 ? ' personal best' : ' personal bests') : '',
            ].filter(Boolean).join(' / '),
            timestamp, dateLabel: dateLabel(timestamp, true), icon: 'figure.run', badgeColor: primary,
        });
        return { timestamp, dateLabel: dateLabel(timestamp), volume };
    }).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

    const weight = data.weights.map(w => {
        const label = dateLabel(w.logged_at);
        activities.push({
            id: w.id, type: 'weight', title: 'Weigh-In: ' + w.weight_kg + ' kg (' + Math.round(w.weight_kg * 2.20462) + ' lbs)',
            subtitle: 'Body Weight Progression Log', timestamp: w.logged_at, dateLabel: label,
            icon: 'scalemass.fill', badgeColor: '#00C7BE',
        });
        return { dateLabel: label, weightKg: w.weight_kg, timestamp: w.logged_at };
    });

    const calories = new Map<string, number>();
    for (const m of data.meals) {
        const key = localDateKey(m.logged_at);
        calories.set(key, (calories.get(key) ?? 0) + (m.calories || 0));
        activities.push({
            id: m.id, type: 'nutrition', title: (m.meal_type || 'Meal') + ': ' + (m.name || 'Food Item'),
            subtitle: m.calories + ' kcal • P: ' + m.protein + 'g C: ' + m.carbs + 'g F: ' + m.fats + 'g',
            timestamp: m.logged_at, dateLabel: dateLabel(m.logged_at, true), icon: 'fork.knife', badgeColor: '#12B76A',
        });
    }
    const intake = new Map<string, number>();
    const metrics = waterMl === undefined ? data.metrics : [
        ...data.metrics.filter(row => row.log_date !== day),
        { log_date: day, water_intake: waterMl },
    ];
    for (const met of metrics) {
        if (!(met.water_intake > 0)) continue;
        intake.set(met.log_date, met.water_intake);
        const timestamp = met.log_date + 'T12:00:00';
        activities.push({
            id: met.log_date, type: 'water', title: 'Hydration: ' + met.water_intake.toLocaleString() + ' ml logged',
            subtitle: (met.water_intake / 1000).toFixed(2) + ' L total', timestamp, dateLabel: dateLabel(timestamp),
            icon: 'drop.fill', badgeColor: '#2E90FA',
        });
    }
    const nutrition = week.some(d => calories.has(d.dateIso))
        ? week.map(d => ({ ...d, calories: calories.get(d.dateIso) ?? 0 })) : [];
    const water = week.some(d => intake.has(d.dateIso))
        ? week.map(d => ({ ...d, waterMl: intake.get(d.dateIso) ?? 0 })) : [];
    activities.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
    return { activities, trends: { workouts, weight, prs, nutrition, water } };
}

export type HistoricalTrendData = ReturnType<typeof buildActivity>['trends'];

export function filterActivity(items: ActivityItem[], filter: ActivityFilterCategory, day: string) {
    return items.filter(item => (filter === 'all' ? item.type !== 'pr' : item.type === filter)
        && (!day || localDateKey(item.timestamp) === day));
}
