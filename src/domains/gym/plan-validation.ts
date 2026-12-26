export function validatePlan(name: string, rawPrice: string) {
    const text = rawPrice.trim();
    if (!name.trim()) return { error: 'Enter a plan name.' };
    if (!text) return { error: 'Enter a price. Use 0 for a free plan.' };
    const price = Number(text);
    if (!/^\d+(?:\.\d{1,2})?$/.test(text) || price > Number.MAX_SAFE_INTEGER / 100) {
        return { error: 'Enter a non-negative price with up to two decimal places, such as 49.99.' };
    }
    return { price };
}
