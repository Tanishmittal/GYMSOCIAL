/**
 * Date/time utility functions
 */

/**
 * Formats a date into a human-readable "time ago" string.
 * @param date - The date to format (string or Date object)
 * @param options - Optional configuration
 * @param options.short - If true, omits "ago" suffix (e.g., "5m" vs "5m ago")
 * @returns Formatted time ago string
 */
export function formatTimeAgo(
    date: string | Date,
    options?: { short?: boolean }
): string {
    const now = new Date();
    const then = new Date(date);
    const diffMs = now.getTime() - then.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);

    const suffix = options?.short ? '' : ' ago';

    if (diffSecs < 60) return 'Just now';
    if (diffMins < 60) return `${diffMins}m${suffix}`;
    if (diffHours < 24) return `${diffHours}h${suffix}`;
    if (diffDays < 7) return `${diffDays}d${suffix}`;
    if (diffWeeks < 4) return `${diffWeeks}w${suffix}`;
    if (diffMonths < 12) return `${diffMonths}mo${suffix}`;
    return `${diffYears}y${suffix}`;
}

/**
 * Returns the raw timestamp for sorting purposes
 */
export function getTimestamp(date: string | Date): number {
    return new Date(date).getTime();
}
