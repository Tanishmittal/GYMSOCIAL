export interface Gym {
    id: string;
    name: string;
    imageUrl: string;
    badge?: string;
    rating: number;
    logoUrl?: string;
    location?: string;
    distance: string;
    tags: string[];
}

export type UserRole = 'member' | 'trainer' | 'gym_owner' | 'admin';

export interface Profile {
    id: string;
    name: string;
    username?: string;
    avatar: string;
    isTrainer: boolean; // Flat UI flag: true if entry exists in 'trainers' table
    isVerified?: boolean;
    location?: string;
    // Trainer Specifics (optional)
    specialty?: string;
    rating?: number;
    experience?: string;
    // Social Specifics (optional)
    mutualCount?: number;
    followersCount?: number;
    followingCount?: number;
    // Biometrics (Phase 40)
    age?: number;
    height?: number;
    weight?: number;
    gender?: string;
    activityLevel?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
    fitnessGoal?: 'fat_loss' | 'muscle_gain' | 'strength' | 'maintenance' | 'endurance';
    equipmentAccess?: string[];
}

export interface User extends Profile {
    // Union of profile and auth fields if needed, 
    // for now used as alias for updates
}

export interface UserPR {
    id: string;
    exercise: string;
    value: string;
    unit: string;
    date: string;
    created_at?: string;
}

// Deprecated: Moving towards unified Profile
export interface Trainer extends Profile {
    specialty: string;
    rating: number;
}

export interface FollowableUser {
    id: string;
    name: string;
    avatar: string;
    mutualCount: number;
    isTrainer?: boolean;
}

export interface Workout {
    id: string;
    title: string;
    image: string;
    duration: string;
    difficulty: string;
    category: string;
}

export interface PostPersonTag {
    id: string;
    name: string;
}

export interface Post {
    id: string;
    userId: string;
    user: {
        id: string;
        name: string;
        avatar: string;
        location?: string;
        isVerified?: boolean;
    };
    gym?: {
        id: string;
        name: string;
        logoUrl: string;
    } | null;
    imageUrl?: string;
    videoUrl?: string;
    mediaType?: 'image' | 'video';
    content: string;
    likesCount: number;
    commentsCount: number;
    viewsCount?: number;
    hasLiked?: boolean;
    hasSaved?: boolean;
    timeAgo: string;
    location?: string;
    stats?: { label: string; value: string; type: string }[];
    achievement?: string;
    taggedPeople?: PostPersonTag[];
}

export interface GymProfile extends Gym {
    owner?: { id: string; name: string; avatar?: string };
    headerUrl?: string; // Mapped from image_url
    followers: string;
    classesCount: number;
    access: string;
    about: string;
    gallery: string[];
    trainers: { id: number; name: string; avatar: string; specialty: string }[];
    pricing: { id: string; title: string; price: string; period: string; features: string[]; isPopular: boolean }[];
    classes: { id: string; time: string; ampm: string; title: string; instructor: string; duration: string }[];
    amenities: { id: string; name: string; icon: string }[];
    equipment: string[];
    members?: any[];
    reviews?: any[];
    events: { id: string; title: string; date: string; imageUrl: string }[];
    faqs: { id: string; question: string; answer: string }[];
    contact: {
        phone?: string;
        email?: string;
        website?: string;
        instagram?: string;
        facebook?: string;
    };
}

export interface GymFormData {
    name: string;
    location: string;
    about: string;
    contactPhone: string;
    contactEmail: string;
    website: string;
    instagram: string;
    facebook: string;
    logoUrl: string;
    headerUrl: string;
    gallery: string[];
    amenities: string[];
    equipment: string[];
    pricing: { name: string; price: string; period: string }[];
    classes: string[];
    trainers: string[];
    events: { title: string; date: string }[];
    faqs: { question: string; answer: string }[];
    followers?: string;
    hours?: string;
}

export interface Story {
    id: string;
    userId: string;
    user: {
        id: string;
        name: string;
        avatar: string;
        username?: string;
    };
    imageUrl: string;
    timeAgo: string;
    isSeen: boolean;
    viewsCount?: number;
}

export interface WorkoutSession {
    id: string;
    user_id: string;
    gym_id?: string;
    title: string;
    duration?: string;
    started_at: string;
    ended_at?: string;
    exercise_logs?: {
        id: string;
        exercise_id?: string;
        exercise_name?: string;
        sets?: {
            id: string;
            weight: number;
            reps: number;
            rpe?: number;
            is_pr?: boolean;
        }[];
    }[];
}
