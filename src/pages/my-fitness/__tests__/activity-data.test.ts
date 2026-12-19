import { ActivityData, buildActivity, chartX, filterActivity, weekEnding } from '../activity-data';

const day = '2027-01-01';
const empty: ActivityData = { workouts: [], weights: [], records: [], meals: [], metrics: [] };

test('trends stay anchored to the supplied local day across a year boundary', () => {
    const dates = weekEnding(day).map(d => d.dateIso);
    expect(dates[0]).toBe('2026-12-26');
    expect(dates[6]).toBe(day);
    const result = buildActivity({ ...empty, metrics: [
        { log_date: '2026-12-25', water_intake: 500 }, { log_date: day, water_intake: 0 },
    ] }, day, 'black');
    expect(result.trends.water).toEqual([]);
    expect(result.trends.nutrition).toEqual([]);
});

test('weekly trends combine meals and only pad days after a log exists', () => {
    const meal = { name: 'Meal', calories: 100, protein: 1, fats: 1, carbs: 1, user_id: 'u', meal_type: 'Snack', logged_at: day + 'T00:02:00' };
    const result = buildActivity({ ...empty, meals: [{ ...meal, id: 'a' }, { ...meal, id: 'b' }],
        metrics: [{ log_date: '2026-12-31', water_intake: 250 }] }, day, 'black');
    expect(result.trends.nutrition.map(d => d.calories)).toEqual([0, 0, 0, 0, 0, 0, 200]);
    expect(result.trends.water.map(d => d.waterMl)).toEqual([0, 0, 0, 0, 0, 250, 0]);
    expect(filterActivity(result.activities, 'water', day)).toHaveLength(0);
});

test('records follow completion day and appear once inside the workout on All', () => {
    const stamp = day + 'T00:01:00';
    const pr = { id: 'p', sessionId: 'w', exercise: 'Press', date: 'DEC 2026', value: '55', unit: 'kg' };
    const result = buildActivity({ ...empty, records: [{ ...pr, created_at: stamp }, pr, { ...pr, created_at: 'bad' }],
        workouts: [{ id: 'w', created_at: stamp, started_at: '2026-12-31T23:20:00', ended_at: stamp,
            exercises: [{ sets: [{ weight: 55, reps: 10 }] }] }] }, day, 'black');
    expect(filterActivity(result.activities, 'all', day)).toMatchObject([{ id: 'w', detail: '1 personal best' }]);
    expect(filterActivity(result.activities, 'pr', day)).toMatchObject([{ id: 'p' }]);
    expect(filterActivity(result.activities, 'pr', '2026-12-31')).toEqual([]);
    expect(result.trends.workouts[0].volume).toBe(550);
    expect(result.trends.prs).toHaveLength(1);
    expect(chartX(0, 1, 310)).toBe(155);
});
