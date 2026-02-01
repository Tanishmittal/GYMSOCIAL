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

export interface Trainer {
    id: string;
    name: string;
    avatar: string;
    specialty: string;
    rating: number;
}

export interface Workout {
    id: string;
    title: string;
    image: string;
    duration: string;
    difficulty: string;
    category: string;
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
    imageUrl?: string;
    content: string;
    likesCount: number;
    commentsCount: number;
    hasLiked?: boolean;
    timeAgo: string;
    location?: string;
    stats?: { label: string; value: string; type: string }[];
    achievement?: string;
}

export interface FollowableUser {
    id: string;
    name: string;
    avatar: string;
    mutualCount: number;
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
    events: string[];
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
}
