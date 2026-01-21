import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';

export const SocialService = {
    async getFeed(limit = 10, page = 0) {
        const from = page * limit;
        const to = from + limit - 1;

        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) return { data: [], error: authError || new Error('Not authenticated') };
        const currentUserId = authData.user.id;

        const { data, error } = await supabase
            .from('posts')
            .select(`
                *,
                author:profiles!author_id(*),
                likes:post_likes(count),
                comments:post_comments(count),
                user_has_liked:post_likes(user_id)
            `)
            .order('created_at', { ascending: false })
            .range(from, to);

        if (error) return { error };

        // Transform to frontend Post type
        const posts = data
            .filter((item: any) => item.author) // Skip posts with missing author
            .map((item: any) => ({
                id: item.id,
                userId: item.author_id,
                user: {
                    id: item.author.id,
                    name: item.author.full_name || item.author.username || 'Unknown User',
                    avatar: item.author.avatar_url || '',
                    isVerified: item.author.is_verified || false
                },
                content: item.content || '',
                imageUrl: item.image_url || '',
                location: item.location || null,
                likesCount: item.likes?.[0]?.count || 0,
                commentsCount: item.comments?.[0]?.count || 0,
                timeAgo: formatTimeAgo(item.created_at),
                hasLiked: (item.user_has_liked ?? []).some((r: { user_id: string }) => r.user_id === currentUserId)
            }));

        return { data: posts, error: null };
    },

    async getUserPosts(userId: string, limit = 12) {
        const { data, error } = await supabase
            .from('posts')
            .select('*')
            .eq('author_id', userId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) return { error };

        const posts = (data || []).map((item: any) => ({
            id: item.id,
            imageUrl: item.image_url || '',
            content: item.content || ''
        }));

        return { data: posts, error: null };
    },

    async toggleLike(postId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };
        const userId = user.id;
        // Check if liked
        const { data: existing } = await supabase
            .from('post_likes')
            .select('post_id')
            .eq('post_id', postId)
            .eq('user_id', userId)
            .single();

        if (existing) {
            return await supabase
                .from('post_likes')
                .delete()
                .eq('post_id', postId)
                .eq('user_id', userId);
        } else {
            return await supabase
                .from('post_likes')
                .insert({ post_id: postId, user_id: userId });
        }
    },

    async addComment(postId: string, content: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };
        const userId = user.id;
        return await supabase
            .from('post_comments')
            .insert({
                post_id: postId,
                author_id: userId,
                content
            })
            .select('*, author:profiles!author_id(*)');
    },

    async followUser(followerId: string, followingId: string) {
        const { error } = await supabase.from('followers').insert({
            follower_id: followerId,
            following_id: followingId
        });
        return { error };
    },

    async unfollowUser(followerId: string, followingId: string) {
        const { error } = await supabase.from('followers').delete().match({
            follower_id: followerId,
            following_id: followingId
        });
        return { error };
    }
};
