function parsePositiveDecimal(input: string) {
    const value = Number(input.replace(',', '.'));
    return /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(input.trim()) && Number.isFinite(value) && value > 0
        ? value
        : null;
}

export function parseFitnessBasics(age: string, height: string, weight: string) {
    const years = Number(age);
    return {
        age: /^\d+$/.test(age.trim()) && years >= 13 && years <= 120 ? years : null,
        height: parsePositiveDecimal(height),
        weight: parsePositiveDecimal(weight),
    };
}
