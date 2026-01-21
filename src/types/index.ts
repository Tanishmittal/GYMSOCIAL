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
    timeAgo?: string;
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
        type: 'weight' | 'strength' | 'cardio' | 'plyometrics' | 'duration' | 'reps';
    }[];
    content: string;
    likesCount: number;
    commentsCount: number;
    hasLiked?: boolean;
}

export interface Gym {
    id: string;
    name: string;
    imageUrl: string;
    badge?: string;
    rating: number;
    distance: string;
    tags: string[];
}

export interface Trainer {
    id: string;
    name: string;
    avatar: string;
    specialty: string;
    rating: number;
}

export interface FollowableUser {
    id: string;
    name: string;
    avatar: string;
    mutualCount: number;
    isFollowing?: boolean;
}

export interface Workout {
    id: string;
    title: string;
    imageUrl: string;
    duration: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
}
