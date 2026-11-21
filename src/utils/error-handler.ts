/**
 * Utility to sanitize and translate technical/backend errors into user-friendly messages.
 * Prevents raw network exceptions, database schemas, or Java stack traces from leaking to end users.
 */

export function getFriendlyErrorMessage(
    error: unknown,
    fallback = 'Something went wrong. Please try again.'
): string {
    if (!error) return fallback;

    let message = '';
    if (typeof error === 'string') {
        message = error;
    } else if (error instanceof Error) {
        message = error.message;
    } else if (typeof error === 'object' && error !== null && 'message' in error) {
        message = String((error as { message: unknown }).message);
    } else {
        message = String(error);
    }

    const lower = message.toLowerCase();

    // 1. Network / Connectivity / DNS failures
    if (
        lower.includes('fetch failed') ||
        lower.includes('network request failed') ||
        lower.includes('unknownhostexception') ||
        lower.includes('timeout') ||
        lower.includes('econnrefused') ||
        lower.includes('failed to fetch') ||
        lower.includes('placeholder.supabase.co')
    ) {
        return 'Unable to connect to the server. Please check your internet connection and try again.';
    }

    // 2. Authentication specific errors
    if (lower.includes('invalid login credentials') || lower.includes('invalid_grant')) {
        return 'Incorrect email or password. Please try again.';
    }
    if (lower.includes('user already registered') || lower.includes('already exists')) {
        return 'An account with this email already exists. Please log in instead.';
    }
    if (lower.includes('password should be') || lower.includes('weak password')) {
        return 'Password must be at least 6 characters.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
        return 'Too many attempts. Please wait a moment and try again.';
    }
    if (lower.includes('email not confirmed')) {
        return 'Please confirm your email address before logging in.';
    }

    // 3. Database / SQL / Postgres internal leaks
    if (
        lower.includes('violates') ||
        lower.includes('postgres') ||
        lower.includes('syntax error') ||
        lower.includes('column') ||
        lower.includes('relation') ||
        lower.includes('jwt') ||
        lower.includes('stacktrace')
    ) {
        return 'Unable to complete this request right now. Please try again later.';
    }

    // Return the message if it's already a concise, user-facing sentence
    return message.length > 0 && message.length < 120 ? message : fallback;
}
