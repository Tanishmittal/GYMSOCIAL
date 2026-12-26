export function parsePlanPerks(text: string): string[] {
    return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

// Legacy plans may store a billing period alone, a list, or a JSON plan object.
export function getPlanFeatures(plan: { features?: unknown }): string[] {
    let value = plan.features;
    if (typeof value === 'string') {
        const text = value.trim();
        if (!text) return [];
        try {
            value = JSON.parse(text);
        } catch {
            if ((text.startsWith('{') || text.startsWith('[')) || !/[\n,]/.test(text)) return [];
            value = text.split(/[\n,]+/);
        }
    }
    if (value && typeof value === 'object' && 'features' in value) value = value.features;
    return Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string').map(item => item.trim()).filter(Boolean)
        : [];
}
