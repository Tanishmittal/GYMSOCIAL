import { formatPost } from '@/domains';
import { Story } from '@/types';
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

        // Transform to frontend Post type using domain logic
        const posts = (data || [])
            .map((item: any) => formatPost(item, currentUserId))
            .filter((post): post is NonNullable<typeof post> => post !== null);

        return { data: posts, error: null };
    },

    async getStories() {
        const { data, error } = await supabase
            .from('stories')
            .select(`
                id,
                created_at,
                image_url,
                user:profiles!user_id(id, username, full_name, avatar_url)
            `)
            .gt('expires_at', new Date().toISOString())
            .order('created_at', { ascending: false });

        if (error) return { error };

        const stories: Story[] = (data || []).map((story: any) => ({
            id: story.id,
            userId: story.user?.id,
            user: {
                id: story.user?.id,
                name: story.user?.full_name || story.user?.username || 'User',
                avatar: story.user?.avatar_url || '',
                username: story.user?.username,
            },
            imageUrl: story.image_url,
            // Calculate timeAgo simplified for now
            timeAgo: '1h',
            isSeen: false,
        }));

        return { data: stories, error: null };
    },

    async getUserPosts(userId: string, limit = 12) {
        const { data: authData } = await supabase.auth.getUser();
        const currentUserId = authData.user?.id || null;

        const { data, error } = await supabase
            .from('posts')
            .select(`
                *,
                author:profiles!author_id(*),
                likes:post_likes(count),
                comments:post_comments(count),
                user_has_liked:post_likes(user_id)
            `)
            .eq('author_id', userId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) return { error };

        const posts = (data || [])
            .map((item: any) => formatPost(item, currentUserId))
            .filter((post): post is NonNullable<typeof post> => post !== null);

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
    },

    async createPost(content: string, imageUrl?: string, stats?: any[], location?: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { data: null, error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('posts')
            .insert({
                author_id: user.id,
                content: content || '',
                image_url: imageUrl || '',
                location: location || '',
                stats: stats || null
            })
            .select()
            .single();

        return { data, error };
    },

    async createStory(imageUrl: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };

        const { data, error } = await supabase
            .from('stories')
            .insert({
                user_id: user.id,
                image_url: imageUrl
            })
            .select()
            .single();

        return { data, error };
    }
};
