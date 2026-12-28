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

export type User = Profile;

export interface UserPR {
    sessionId?: string;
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
    ownerId?: string | null;
    owner?: { id: string; name: string; avatar?: string };
    mapUrl?: string;
    latitude?: number | null;
    longitude?: number | null;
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
    membershipTimezone?: string;
    name: string;
    location: string;
    mapUrl?: string;
    latitude?: number | null;
    longitude?: number | null;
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
    pricing: { name: string; price: string; period: string; currency?: string; features?: string[] }[];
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

export type MembershipStatus = 'pending' | 'active' | 'rejected' | 'expired' | 'paused' | 'cancelled';
export type PaymentStatus = 'paid' | 'unpaid' | 'partial' | 'overdue';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank_transfer' | 'other';

export interface GymPlanSummary {
    id?: string | null;
    name?: string | null;
    price?: number | null;
    currency?: string | null;
    period?: string | null;
}

export interface GymMembershipTerm {
    id: string;
    plan_id: string | null;
    plan_name: string | null;
    price: number;
    currency: string;
    period: string;
    start_date: string;
    end_date: string;
    amount_paid: number;
    cancelled_at?: string | null;
}

export interface GymMembership {
    id: string;
    gym_id: string;
    user_id: string;
    role: 'member' | 'admin';
    status: MembershipStatus;
    created_at: string;
    plan_id?: string | null;
    plan_name?: string | null;
    plan_price?: number | null;
    plan_currency?: string | null;
    plan_period?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    payment_status?: PaymentStatus | null;
    payment_method?: PaymentMethod | null;
    amount_paid?: number | null;
    billed_amount?: number | null;
    last_paid_at?: string | null;
    owner_notes?: string | null;
    membership_timezone?: string;
    current_term?: GymMembershipTerm;
    upcoming_term?: GymMembershipTerm;
    earlier_terms?: GymMembershipTerm[];
    earlier_base_balance?: { amount: number; currency: string; planName?: string | null; startDate?: string | null };
    user?: {
        id: string;
        full_name?: string | null;
        username?: string | null;
        avatar_url?: string | null;
        is_verified?: boolean | null;
    } | null;
    gym?: {
        id: string;
        name: string;
        address?: string | null;
        image_url?: string | null;
        config?: {
            logoUrl?: string | null;
        } | null;
    } | null;
}

export interface GymMembershipPayment {
    id: string;
    term_id?: string | null;
    membership_id: string;
    gym_id: string;
    user_id: string;
    amount: number;
    currency: string;
    payment_method: PaymentMethod;
    notes?: string | null;
    recorded_by?: string | null;
    paid_at: string;
}
