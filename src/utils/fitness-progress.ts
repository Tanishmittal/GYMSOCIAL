export function durationMinutes(value: unknown) {
    const raw = String(value ?? '').trim();
    const clock = raw.match(/^(?:(\d+) days? )?(\d+):(\d+):(\d+(?:\.\d+)?)$/);
    if (clock) return Number(clock[1] || 0) * 1440 + Number(clock[2]) * 60 + Number(clock[3]) + Number(clock[4]) / 60;
    const parts = Array.from(raw.matchAll(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)/gi));
    if (parts.length) return parts.reduce((n, [, amount, unit]) => n + Number(amount) * (/^h/i.test(unit) ? 60 : 1), 0);
    return Number.isFinite(Number(raw)) ? Math.max(0, Number(raw)) : 0;
}

export function durationLabel(value: unknown) {
    const minutes = Math.round(durationMinutes(value));
    return minutes ? minutes + ' min' : 'Duration unknown';
}

export function goalPercent(start: number, current: number, target: number) {
    const distance = target - start;
    if (!distance) return current === target ? 100 : 0;
    const progress = (current - start) / distance;
    return progress >= 1 ? 100 : Math.max(0, Math.floor(progress * 100 + 1e-8));
}

export function trackingStreak(scoresNewestFirst: number[]) {
    let count = 0;
    for (const score of scoresNewestFirst.slice(scoresNewestFirst[0] === 0 ? 1 : 0)) {
        if (!score) break;
        count++;
    }
    return count;
}

export interface PlannedMove {
    name: string;
    exerciseId?: string;
    sets: number;
    reps: string;
    rest?: number;
}

export interface PlannedWorkout {
    title: string;
    exercises: PlannedMove[];
}

export function splitKey(userId: string) {
    return '@gymsocial_active_split_routine:' + userId;
}

export function dayExercises(rows: any[], day: { day_number: number; exercises?: any[] }) {
    const matching = rows.filter(row => {
        const marker = row.notes?.match(/^Day (\d+)(?:\s*:|$)/);
        return marker ? Number(marker[1]) === day.day_number : Math.floor(row.order_index / 100) === day.day_number - 1;
    });
    return matching.length ? matching.sort((a, b) => a.order_index - b.order_index) : day.exercises ?? [];
}
