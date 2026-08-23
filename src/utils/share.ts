import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

/**
 * Creates a dynamic deep link URL for sharing content across environments.
 * In development / web: generates local or current origin URL
 * In standalone native app: generates app scheme deep link (e.g. gymsocial://post/123)
 */
export function getAppShareUrl(path: string): string {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin) {
        return `${window.location.origin}${cleanPath}`;
    }
    return Linking.createURL(cleanPath);
}

/**
 * Shares a GymSocial post via the native system share sheet.
 */
export async function sharePost(post: {
    id: string;
    content?: string;
    user?: { name?: string } | null;
    gym?: { name?: string } | null;
}) {
    try {
        const shareUrl = getAppShareUrl(`/post/${post.id}`);
        const authorName = post.user?.name || post.gym?.name || 'GymSocial User';
        const snippet = post.content ? `\n"${post.content}"\n` : '\n';

        await Share.share({
            title: `${authorName} on GYMSOCIAL`,
            message: `Check out this post by ${authorName} on GYMSOCIAL!${snippet}${shareUrl}`,
            url: Platform.OS === 'ios' ? shareUrl : undefined,
        });
    } catch (error) {
        console.error('Error sharing post:', error);
    }
}

/**
 * Shares a Gym profile via the native system share sheet.
 */
export async function shareGym(gym: { id: string; name: string; location?: string }) {
    try {
        const shareUrl = getAppShareUrl(`/gym/${gym.id}`);
        const locationText = gym.location ? `${gym.location}\n` : '';

        await Share.share({
            title: gym.name,
            message: `Check out ${gym.name} on GYMSOCIAL!\n${locationText}${shareUrl}`,
            url: Platform.OS === 'ios' ? shareUrl : undefined,
        });
    } catch (error) {
        console.error('Error sharing gym:', error);
    }
}
