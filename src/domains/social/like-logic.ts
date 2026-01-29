/**
 * Domains Layer
 * - Pure business logic only
 * - No API calls, no React, no side effects
 * - Input → Output transformations
 */

/**
 * Calculates the next like state for a post.
 * Useful for optimistic UI updates.
 */
export function calculateLikeState(
    currentCount: number,
    isCurrentlyLiked: boolean
): { likesCount: number; hasLiked: boolean } {
    if (isCurrentlyLiked) {
        return {
            likesCount: Math.max(0, currentCount - 1),
            hasLiked: false,
        };
    } else {
        return {
            likesCount: currentCount + 1,
            hasLiked: true,
        };
    }
}
