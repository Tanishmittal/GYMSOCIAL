export function aggregateCount(value?: { count: number } | { count: number }[] | null) {
    return (Array.isArray(value) ? value[0] : value)?.count ?? 0;
}
