import { FollowableUser, Gym, Post, Story, Trainer, Workout } from '@/types';

/**
 * Mock data for development and previews
 */

export const MOCK_STORIES: Story[] = [
    { id: '1', userId: 'u1', user: { id: 'u1', name: 'Coach Sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200' }, imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400', timeAgo: '2h', isSeen: false },
    { id: '2', userId: 'u2', user: { id: 'u2', name: 'Mike P.', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200' }, imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400', timeAgo: '5h', isSeen: false },
    { id: '3', userId: 'u3', user: { id: 'u3', name: 'Flex Gym', avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200' }, imageUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400', timeAgo: '1h', isSeen: false },
    { id: '4', userId: 'u4', user: { id: 'u4', name: 'Jessica R.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200' }, imageUrl: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400', timeAgo: 'Just now', isSeen: false },
];

export const MOCK_GYMS: Gym[] = [
    { id: 'g1', name: 'Iron Empire Fitness', imageUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800', badge: 'HIGH ENERGY', rating: 4.9, distance: '0.8 miles', tags: ['HIIT', 'Crossfit', 'Sauna'] },
    { id: 'g2', name: 'Zenith Yoga', imageUrl: 'https://images.unsplash.com/photo-1545208393-216c7ad81635?w=800', badge: 'QUIET', rating: 4.8, distance: '1.4 miles', tags: ['Yoga', 'Meditation'] },
    { id: 'g3', name: 'Power House', imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800', rating: 4.7, distance: '2.1 miles', tags: ['Bodybuilding', 'Powerlifting'] },
];

export const MOCK_TRAINERS: Trainer[] = [
    { id: 't1', name: 'Alex Rivera', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400', specialty: 'Strength Coach', rating: 5.0, isTrainer: true },
    { id: 't2', name: 'Maya Sun', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400', specialty: 'Mobility Expert', rating: 4.9, isTrainer: true },
    { id: 't3', name: 'David C.', avatar: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=400', specialty: 'HIIT Trainer', rating: 4.7, isTrainer: true },
];

export const MOCK_SUGGESTED_USERS: FollowableUser[] = [
    { id: 'u10', name: 'Leo Fitness', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400', mutualCount: 12, isTrainer: false },
    { id: 'u11', name: 'Sarah Strong', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e16fd9c?w=400', mutualCount: 8, isTrainer: false },
    { id: 'u12', name: 'Marc Muscle', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400', mutualCount: 15, isTrainer: false },
];

export const MOCK_WORKOUTS: Workout[] = [
    { id: 'w1', title: 'Full Body HIIT', image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800', duration: '45 min', difficulty: 'Advanced', category: 'HIIT' },
    { id: 'w2', title: 'Power Lifting', image: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800', duration: '60 min', difficulty: 'Pro', category: 'Strength' },
    { id: 'w3', title: 'Morning Flow', image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800', duration: '30 min', difficulty: 'Beginner', category: 'Flexibility' },
    { id: 'w4', title: 'Upper Body Blast', image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800', duration: '40 min', difficulty: 'Intermediate', category: 'Strength' },
];

export const MOCK_TRENDING_POSTS: Post[] = [
    {
        id: 'p1',
        userId: 'u1',
        user: { id: 'u1', name: 'Mike P.', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200' },
        timeAgo: '2h',
        imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
        likesCount: 124,
        commentsCount: 18,
        content: 'PR Today!'
    },
    {
        id: 'p2',
        userId: 'u2',
        user: { id: 'u2', name: 'Sarah Strong', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200' },
        timeAgo: '4h',
        imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800',
        likesCount: 256,
        commentsCount: 42,
        content: 'HIIT Session'
    },
];

export const MOCK_MEALS = [
    { id: '1', name: 'Eggs & Avocado Toast', calories: 450, protein: 24, type: 'Breakfast' },
    { id: '2', name: 'Chicken Breast & Rice', calories: 600, protein: 45, type: 'Lunch' },
];
