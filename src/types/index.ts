export interface User {
    id: string;
    name: string;
    username?: string;
    avatar: string;
    title?: string;
    bio?: string;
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

export interface WorkoutSet {
    id?: string;
    weight: number;
    reps: number;
    rpe?: number;
    is_pr?: boolean; // Database uses snake_case, service maps to camelCase sometimes. Let's decide.
    // Actually, looking at the service, it inserts snake_case literals.
    // Let's stick to the structure returned by Supabase select, which is snake_case column names.
}

export interface ExerciseLog {
    id: string;
    exercise_name: string;
    sets: WorkoutSet[];
}

export interface WorkoutSession {
    id: string;
    user_id: string;
    title: string;
    started_at: string;
    ended_at?: string;
    duration?: string;
    exercise_logs?: ExerciseLog[];
}

export interface UserGoal {
    id: string;
    user_id: string;
    title: string;
    target_value: number;
    current_value: number;
    unit: string;
    goal_type: 'strength' | 'cardio' | 'habit';
    exercise_name?: string;
    deadline?: string;
    is_completed: boolean;
    history?: { date: string; value: number }[];
}

export interface UserSchedule {
    id: string;
    user_id: string;
    day_index: number; // 0-6 (Mon-Sun generally, or Sun-Sat depending on usage)
    ex_label: string;
    ex_muscles: string;
    ex_icon: string;
    ex_details?: string[];
    nut_label: string;
    nut_calories: number;
    nut_protein: number;
    nut_icon: string;
    nut_details?: string[];
}

export interface UserPR {
    id: string;
    exercise: string;
    value: string;
    unit: string;
    date: string;
    change?: string;
}

export interface GymPlan {
    name: string;
    price: number;
    features: string;
}

export interface GymClass {
    id: string;
    name: string;
    start_time: string;
    duration: string;
    instructor?: { full_name: string; avatar_url: string };
    spots_left?: number;
}

export interface GymProfile extends Gym {
    headerUrl?: string; // Mapped from image_url
    location: string;
    about?: string; // Mapped from description
    logoUrl?: string; // From config
    followers?: number;
    classesCount?: number;
    access?: string;
    amenities?: string[];
    pricing?: GymPlan[];
    equipment?: string[];
    faqs?: { question: string; answer: string }[];
    events?: any[];
    gallery?: string[];
    trainers?: Trainer[];
    reviews?: any[];
    classes?: GymClass[];
    contactPhone?: string;
    contactEmail?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
    hours?: string;
}

export interface GymFormData {
    name: string;
    about: string;
    location: string;
    headerUrl: string;
    logoUrl: string;
    hours: string;
    gallery: string[];
    amenities: string[];
    pricing: string[]; // "Name - $Price / Period" format
    contactPhone: string;
    contactEmail: string;
    website: string;
    instagram: string;
    facebook: string;
    equipment: string[];
    trainers: any[];
    faqs: any[];
    events: any[];
}
