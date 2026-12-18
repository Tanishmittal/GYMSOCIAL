export function estimateMaxLbs(kg: number, reps: number) {
    if (!(kg > 0 && reps > 0)) return 0;
    return Math.round(kg * 2.20462 * (reps === 1 ? 1 : 1 + reps / 30));
}
