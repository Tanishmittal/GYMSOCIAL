/**
 * Domains Layer
 * - Pure business logic only
 * - No API calls, no React, no side effects
 * - Input → Output transformations
 */

import { Post } from '@/types';
import { formatTimeAgo } from '@/utils/date';

/**
 * Transforms a raw database post row into a frontend Post object.
 * Handles edge cases like missing authors or invalid data.
 */
export function formatPost(item: any, currentUserId: string | null): Post | null {
    if (!item || !item.author) {
        return null; // Skip posts with no author data
    }

    // Handle gym-branded posts
    const gym = item.gym ? {
        id: item.gym.id,
        name: item.gym.name,
        logoUrl: item.gym.config?.logoUrl || item.gym.image_url || '',
    } : null;

    return {
        id: item.id,
        userId: item.author_id,
        user: {
            id: item.author.id,
            name: item.author.full_name || item.author.username || 'Unknown User',
            avatar: item.author.avatar_url || '',
            isVerified: item.author.is_verified || false,
            location: item.author.location || null,
        },
        gym, // null if user post, object if gym post
        content: item.content || '',
        location: item.location || null,
        imageUrl: item.image_url || '',
        videoUrl: item.video_url || '',
        mediaType: item.media_type || (item.video_url || (item.image_url && (item.image_url.endsWith('.mp4') || item.image_url.endsWith('.mov'))) ? 'video' : (item.image_url ? 'image' : null)),
        likesCount: item.likes?.[0]?.count || 0,
        commentsCount: item.comments?.[0]?.count || 0,
        viewsCount: item.views_count ?? 0,
        timeAgo: formatTimeAgo(item.created_at),
        hasLiked: (item.user_has_liked ?? []).some((r: { user_id: string }) => r.user_id === currentUserId),
        hasSaved: (item.user_has_saved ?? []).some((r: { user_id: string }) => r.user_id === currentUserId),
        achievement: item.achievement || null,
        stats: item.stats || [],
        taggedPeople: Array.isArray(item.tagged_people) ? item.tagged_people.filter(
            (tag: unknown) => tag && typeof tag === 'object' &&
                'id' in tag && typeof tag.id === 'string' && 'name' in tag && typeof tag.name === 'string'
        ) : [],
    };
}
