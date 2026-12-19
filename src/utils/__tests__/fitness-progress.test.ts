import { dayExercises, durationMinutes, goalPercent, splitKey, trackingStreak } from '../fitness-progress';

test('Postgres intervals preserve hours, minutes and seconds', () => {
    expect(durationMinutes('00:15:00') + durationMinutes('01:30:00')).toBe(105);
    expect(durationMinutes('00:00:30')).toBe(0.5);
    expect(durationMinutes('1 hour 20 minutes')).toBe(80);
    expect(durationMinutes(null)).toBe(0);
});

test('both directions start at zero and reach completion at the target', () => {
    expect(goalPercent(80, 75, 70)).toBe(50);
    expect(goalPercent(80, 80, 70)).toBe(0);
    expect(goalPercent(80, 69, 70)).toBe(100);
    expect(goalPercent(40, 50, 80)).toBe(25);
    expect(goalPercent(0, 0, 0)).toBe(100);
});

test('tracking streak survives a new morning but not a missed day', () => {
    expect(trackingStreak([0, 1, 2, 0, 3])).toBe(2);
    expect(trackingStreak([1, 2, 0, 3])).toBe(2);
    expect(trackingStreak([0, 0, 1])).toBe(0);
});

test('repeated names, day 10 and target ranges stay separate', () => {
    const rows = [10, 2, 1].map(n => ({notes: 'Day ' + n + ': Upper', target_reps: '6-8'}));
    expect(dayExercises(rows, {day_number: 1})).toEqual([rows[2]]);
    expect(dayExercises([], {day_number: 3, exercises: rows})).toEqual(rows);
    expect(splitKey('a')).not.toBe(splitKey('b'));
});
