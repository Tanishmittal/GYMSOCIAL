import { formatPost } from '@/domains';
import { Story } from '@/types';
import { formatTimeAgo } from '@/utils/date';
import { supabase } from './client';
import { StorageService } from './storage.service';

export const SocialService = {
    async getPostReportStatus(postId: string, reporterId: string) {
        const { data, error } = await supabase.from('post_reports')
            .select('post_id')
            .eq('reporter_id', reporterId)
            .eq('post_id', postId)
            .maybeSingle();
        return { reported: Boolean(data), error };
    },

    async reportPost(postId: string) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!user) return { error: authError || new Error('Sign in to report a post.') };
        const { error } = await supabase.from('post_reports').insert({ reporter_id: user.id, post_id: postId });
        return { error: error?.code === '23505' ? null : error };
    },

    async muteUser(userId: string) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!user) return { error: authError || new Error('Sign in to mute a user.') };
        const { error } = await supabase.from('muted_users').insert({ user_id: user.id, muted_user_id: userId });
        return { error: error?.code === '23505' ? null : error };
    },

    async unmuteUser(userId: string) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!user) return { error: authError || new Error('Sign in to unmute a user.') };
        return supabase.from('muted_users').delete().eq('user_id', user.id).eq('muted_user_id', userId);
    },

    async getMutedUsers(userId: string) {
        return supabase.from('muted_users')
            .select('muted_user_id, muted_profile:profiles!muted_users_muted_user_id_fkey(full_name, username)')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .overrideTypes<{ muted_user_id: string; muted_profile: { full_name: string | null; username: string | null } | null }[], { merge: false }>();
    },

    async getMutedUserIds(userId: string) {
        const { data, error } = await supabase.from('muted_users').select('muted_user_id').eq('user_id', userId);
        if (error && error.code !== 'PGRST205' && error.code !== '42P01') return { ids: [], error };
        return { ids: (data || []).map(row => row.muted_user_id), error: null };
    },

    async getFeed(limit = 10, page = 0, mode: 'latest' | 'home' = 'latest') {
        const from = page * limit;
        const to = from + limit - 1;

        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) return { data: [], error: authError || new Error('Not authenticated') };
        const currentUserId = authData.user.id;

        const { ids, error: muteError } = await SocialService.getMutedUserIds(currentUserId);
        if (muteError) return { error: muteError };
        const gymFields = mode === 'home'
            ? 'gym:gyms!gym_id(id, name, image_url, config, followed:gym_followers(user_id))'
            : 'gym:gyms!gym_id(id, name, image_url, config)';
        const query = supabase
            .from('posts')
            .select(`
                *,
                author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
                ${gymFields},
                likes:post_likes(count),
                comments:post_comments(count),
                user_has_liked:post_likes(user_id),
                user_has_saved:saved_posts(user_id)
            `)
            .order('created_at', { ascending: false })
            .order('id', { ascending: false })
            .range(from, to);

        if (mode !== 'latest') query.eq('gym.followed.user_id', currentUserId);
        if (ids.length) query.not('author_id', 'in', `(${ids.join(',')})`);
        const { data, error } = await query;

        if (error) return { error };

        if (mode === 'home') {
            // Keep server page boundaries stable and preserve recency within each group.
            const follows = (row: any) => Number(Boolean(row.gym?.followed?.length));
            data?.sort((a, b) => follows(b) - follows(a));
        }
        // Transform to frontend Post type using domain logic
        const posts = (data || [])
            .map((item: any) => formatPost(item, currentUserId))
            .filter((post): post is NonNullable<typeof post> => post !== null);

        return { data: posts, error: null, hasMore: (data?.length ?? 0) === limit };
    },

    async getPost(postId: string) {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) return { data: null, error: sessionError };
        const user = session?.user;
        const query = supabase.from('posts').select(`
            *,
            author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
            gym:gyms!gym_id(id, name, image_url, config),
            likes:post_likes(count),
            comments:post_comments(count),
            user_has_liked:post_likes(user_id),
            user_has_saved:saved_posts(user_id)
        `).eq('id', postId);
        if (user) {
            const { ids, error } = await SocialService.getMutedUserIds(user.id);
            if (error) return { data: null, error };
            if (ids.length) query.not('author_id', 'in', `(${ids.join(',')})`);
        }
        const { data, error } = await query.maybeSingle();
        return { data: data ? formatPost(data, user?.id ?? null) : null, error };
    },

    async getStories() {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) return { error: sessionError };
        if (!session) return { data: [], error: null };

        const [mutedRes, followingRes] = await Promise.all([
            SocialService.getMutedUserIds(session.user.id),
            SocialService.getFollowingUserIds(session.user.id),
        ]);

        if (mutedRes.error) return { error: mutedRes.error };
        if (followingRes.error) return { error: followingRes.error };

        const mutedIds = new Set(mutedRes.ids);
        const allowedUserIds = [
            session.user.id,
            ...[...followingRes.data].filter(id => id !== session.user.id && !mutedIds.has(id)),
        ];

        const { data, error } = await supabase
            .from('stories')
            .select(`
                id,
                user_id,
                created_at,
                image_url,
                views_count,
                user:profiles!user_id(id, username, full_name, avatar_url)
            `)
            .in('user_id', allowedUserIds)
            .gt('expires_at', new Date().toISOString())
            .order('created_at', { ascending: false });

        if (error) {
            console.error('DATABASE ERROR FETCHING STORIES:', error);
            return { error };
        }

        if (!data || data.length === 0) {
            console.log('STORY FETCH: No active stories found in database.');
        }

        const stories: Story[] = (data || []).map((story: any) => ({
            id: story.id,
            userId: story.user_id,
            user: {
                id: story.user?.id,
                name: story.user?.full_name || story.user?.username || 'User',
                avatar: story.user?.avatar_url || '',
                username: story.user?.username,
            },
            imageUrl: story.image_url,
            timeAgo: formatTimeAgo(story.created_at),
            isSeen: false,
            viewsCount: story.views_count ?? 0,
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
                author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
                gym:gyms!gym_id(id, name, image_url, config),
                likes:post_likes(count),
                comments:post_comments(count),
                user_has_liked:post_likes(user_id),
                user_has_saved:saved_posts(user_id)
            `)
            .eq('author_id', userId)
            .is('gym_id', null)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) return { error };

        const posts = (data || [])
            .map((item: any) => formatPost(item, currentUserId))
            .filter((post): post is NonNullable<typeof post> => post !== null);

        return { data: posts, error: null };
    },

    async getGymPosts(gymId: string, limit = 12, page = 0) {
        const from = page * limit;
        const to = from + limit - 1;

        const { data: authData } = await supabase.auth.getUser();
        const currentUserId = authData.user?.id || null;

        const { data, error } = await supabase
            .from('posts')
            .select(`
                *,
                author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
                gym:gyms!gym_id(id, name, image_url, config),
                likes:post_likes(count),
                comments:post_comments(count),
                user_has_liked:post_likes(user_id),
                user_has_saved:saved_posts(user_id)
            `)
            .eq('gym_id', gymId)
            .order('created_at', { ascending: false })
            .range(from, to);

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
            .maybeSingle();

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

    async getPostComments(postId: string) {
        const { data: authData } = await supabase.auth.getUser();
        const currentUserId = authData.user?.id || null;

        const { data, error } = await supabase
            .from('post_comments')
            .select(`
                *,
                author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
                likes:comment_likes(count),
                user_has_liked:comment_likes(user_id)
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) return { error };

        // Transform to include liked status for the current user
        const comments = (data || []).map((item: any) => ({
            ...item,
            likesCount: item.likes?.[0]?.count || 0,
            hasLiked: currentUserId ? (item.user_has_liked || []).some((l: any) => l.user_id === currentUserId) : false
        }));

        return { data: comments, error: null };
    },

    async toggleCommentLike(commentId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { error: new Error('User not authenticated') };
        const userId = user.id;

        const { data: existing } = await supabase
            .from('comment_likes')
            .select('comment_id')
            .eq('comment_id', commentId)
            .eq('user_id', userId)
            .maybeSingle();

        if (existing) {
            return await supabase
                .from('comment_likes')
                .delete()
                .eq('comment_id', commentId)
                .eq('user_id', userId);
        } else {
            return await supabase
                .from('comment_likes')
                .insert({ comment_id: commentId, user_id: userId });
        }
    },

    async addComment(postId: string, content: string, parentId?: string) {
        const trimmedContent = content?.trim();
        if (!trimmedContent) return { data: null, error: new Error('Comment content cannot be empty') };

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { data: null, error: new Error('User not authenticated') };
        const userId = user.id;

        return await supabase
            .from('post_comments')
            .insert({
                post_id: postId,
                author_id: userId,
                content: trimmedContent,
                parent_id: parentId || null
            })
            .select('*, author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer)');
    },

    async followUser(followerId: string, followingId: string) {
        if (!followerId || !followingId || followerId === followingId) {
            return { error: new Error('Invalid follow request') };
        }
        const { error } = await supabase.from('followers').insert({
            follower_id: followerId,
            following_id: followingId
        });
        return { error };
    },

    async unfollowUser(followerId: string, followingId: string) {
        if (!followerId || !followingId) {
            return { error: new Error('Invalid unfollow request') };
        }
        const { error } = await supabase.from('followers')
            .delete()
            .eq('follower_id', followerId)
            .eq('following_id', followingId);
        return { error };
    },

    async isFollowing(followingId: string): Promise<boolean> {
        if (!followingId) return false;
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || user.id === followingId) return false;

        const { data } = await supabase
            .from('followers')
            .select('id')
            .eq('follower_id', user.id)
            .eq('following_id', followingId)
            .maybeSingle();

        return !!data;
    },

    async getFollowingUserIds(followerId?: string): Promise<{ data: Set<string>; error: any }> {
        let currentUserId = followerId;
        if (!currentUserId) {
            const { data: { user } } = await supabase.auth.getUser();
            currentUserId = user?.id;
        }

        if (!currentUserId) {
            return { data: new Set<string>(), error: null };
        }

        const { data, error } = await supabase
            .from('followers')
            .select('following_id')
            .eq('follower_id', currentUserId);

        if (error) {
            return { data: new Set<string>(), error };
        }

        const idSet = new Set<string>((data || []).map((row: any) => row.following_id));
        return { data: idSet, error: null };
    },

    async toggleFollow(followingId: string): Promise<{ isFollowing: boolean; error: Error | null }> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { isFollowing: false, error: new Error('Not authenticated') };
        if (user.id === followingId) return { isFollowing: false, error: new Error('Cannot follow yourself') };

        const currentlyFollowing = await SocialService.isFollowing(followingId);

        if (currentlyFollowing) {
            const { error } = await SocialService.unfollowUser(user.id, followingId);
            return { isFollowing: !error ? false : true, error };
        } else {
            const { error } = await SocialService.followUser(user.id, followingId);
            return { isFollowing: !error ? true : false, error };
        }
    },

    async createPost(content: string, imageUrl?: string, stats?: any[], location?: string, gymId?: string, taggedIds: string[] = []) {
        const trimmedContent = content?.trim() || '';
        const trimmedImageUrl = imageUrl?.trim() || '';

        if (!trimmedImageUrl && !(gymId && trimmedContent)) {
            return { data: null, error: new Error('An image or video is required to create a post') };
        }

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { data: null, error: new Error('User not authenticated') };

        // If posting as gym, validate ownership
        if (gymId) {
            const { data: gym } = await supabase
                .from('gyms')
                .select('owner_id')
                .eq('id', gymId)
                .single();

            if (!gym || gym.owner_id !== user.id) {
                return { data: null, error: new Error('You do not own this gym') };
            }
        }

        const ids = [...new Set(taggedIds)].filter(id => id !== user.id);
        if (ids.length > 10) return { data: null, error: new Error('You can tag up to 10 people.') };

        let tags: { id: string; name: string }[] = [];
        if (ids.length) {
            const { data: people, error } = await supabase.from('profiles')
                .select('id, full_name, username')
                .in('id', ids);
            if (error) return { data: null, error };
            if (people.length !== ids.length) return { data: null, error: new Error('A tagged profile is unavailable.') };
            tags = people.map(person => ({ id: person.id, name: person.username ? `@${person.username}` : person.full_name || 'User' }));
        }

        const { data, error } = await supabase
            .from('posts')
            .insert({
                author_id: user.id,
                content: trimmedContent,
                image_url: trimmedImageUrl,
                location: location?.trim() || '',
                stats: stats || null,
                gym_id: gymId || null,
                ...(tags.length ? { tagged_people: tags } : {}),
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
    },

    async deletePost(postId: string) {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return { error: new Error('Not authenticated') };

            // 1. Fetch post image to delete storage asset (best-effort)
            const { data: postData } = await supabase
                .from('posts')
                .select('image_url')
                .eq('id', postId)
                .eq('author_id', user.id)
                .maybeSingle();

            // 2. Delete post row (PostgreSQL cascade automatically cleans up post_likes, post_comments, comment_likes, and saved_posts)
            const { error } = await supabase
                .from('posts')
                .delete()
                .eq('id', postId)
                .eq('author_id', user.id);

            if (error) {
                console.error('Error deleting post from database:', error);
                return { error };
            }

            // 3. Clean up storage asset asynchronously if present
            if (postData?.image_url) {
                StorageService.deleteFile('posts', postData.image_url).catch((err) => {
                    console.warn('Failed to delete post image from storage:', err);
                });
            }

            return { error: null };
        } catch (err: any) {
            console.error('SocialService.deletePost catch error:', err);
            return { error: err };
        }
    },

    async toggleSavePost(postId: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return { isSaved: false, error: new Error('User not authenticated') };

        const { data: existing } = await supabase
            .from('saved_posts')
            .select('post_id')
            .eq('post_id', postId)
            .eq('user_id', user.id)
            .maybeSingle();

        if (existing) {
            const { error } = await supabase
                .from('saved_posts')
                .delete()
                .eq('post_id', postId)
                .eq('user_id', user.id);
            return { isSaved: false, error };
        } else {
            const { error } = await supabase
                .from('saved_posts')
                .insert({ post_id: postId, user_id: user.id });
            return { isSaved: true, error };
        }
    },

    async getSavedPosts(userId?: string) {
        const { data: authData } = await supabase.auth.getUser();
        const activeUserId = userId || authData.user?.id;
        if (!activeUserId) return { data: [], error: null };

        const { data, error } = await supabase
            .from('saved_posts')
            .select(`
                post:posts(
                    *,
                    author:profiles!author_id(id, username, full_name, avatar_url, title, is_verified, is_trainer),
                    gym:gyms!gym_id(id, name, image_url, config),
                    likes:post_likes(count),
                    comments:post_comments(count),
                    user_has_liked:post_likes(user_id),
                    user_has_saved:saved_posts(user_id)
                )
            `)
            .eq('user_id', activeUserId)
            .order('created_at', { ascending: false });

        if (error) return { data: [], error };

        const posts = (data || [])
            .map((item: any) => formatPost(item.post, activeUserId))
            .filter((post): post is NonNullable<typeof post> => post !== null);

        return { data: posts, error: null };
    },

    async recordPostView(postId: string) {
        if (!postId) return { viewsCount: 0, error: null };
        try {
            const { data, error } = await supabase.rpc('record_post_view', {
                p_post_id: postId,
            });
            if (error) return { viewsCount: 0, error };
            return { viewsCount: (data as number) ?? 0, error: null };
        } catch (err: any) {
            return { viewsCount: 0, error: err };
        }
    },

    async recordStoryView(storyId: string) {
        if (!storyId) return { viewsCount: 0, error: null };
        try {
            const { data, error } = await supabase.rpc('record_story_view', {
                p_story_id: storyId,
            });
            if (error) return { viewsCount: 0, error };
            return { viewsCount: (data as number) ?? 0, error: null };
        } catch (err: any) {
            return { viewsCount: 0, error: err };
        }
    },
};
