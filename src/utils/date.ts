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

/**
 * Formats a timestamp into a time string (e.g. "10:45 AM")
 */
export function formatMessageTime(date: string | Date): string {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * Formats a timestamp into a grouping header (e.g. "Today", "Yesterday", "Monday", "Oct 12")
 */
export function formatMessageDateDivider(date: string | Date): string {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    const now = new Date();

    if (
        d.getDate() === now.getDate() &&
        d.getMonth() === now.getMonth() &&
        d.getFullYear() === now.getFullYear()
    ) {
        return 'Today';
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (
        d.getDate() === yesterday.getDate() &&
        d.getMonth() === yesterday.getMonth() &&
        d.getFullYear() === yesterday.getFullYear()
    ) {
        return 'Yesterday';
    }

    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays < 7) {
        return d.toLocaleDateString([], { weekday: 'long' });
    }

    return d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
}


export function localDateKey(input: Date | string = new Date()): string {
    const d = typeof input === 'string' ? new Date(input) : input;
    if (isNaN(d.getTime())) return '';
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}

export function localDayBounds(date: string) {
    const start = new Date(date + 'T00:00:00');
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start: start.toISOString(), end: end.toISOString() };
}
