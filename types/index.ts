export interface User {
    id: string;
    name: string;
    avatar: string;
    isVerified?: boolean;
    location?: string;
}

export interface Story {
    id: string;
    userId: string;
    user: User;
    imageUrl: string;
    isSeen?: boolean;
}

export interface Post {
    id: string;
    userId: string;
    user: User;
    timeAgo: string;
    location?: string;
    imageUrl: string;
    achievement?: string;
    stats?: {
        label: string;
        value: string;
        type: 'weight' | 'strength' | 'cardio' | 'plyometrics' | string;
    }[];
    content: string;
    likesCount: number;
    commentsCount: number;
    hasLiked?: boolean;
}
