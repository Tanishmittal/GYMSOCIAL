import { useLocalSearchParams, useRouter } from 'expo-router';

// Mock Data - In a real app, this would be fetched from Supabase using the 'id'
const MOCK_OTHER_USER = {
    id: 'u2',
    name: 'Mike P.',
    username: '@mike_pumps',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400',
    title: 'Bodybuilding Enthusiast',
    bio: 'Training for my first show. Dedicated to the grind. Venice Beach local.',
    followers: '1.2k',
    following: '412',
    isVerified: false,
};

const MOCK_COACH_SARAH = {
    name: 'Coach Sarah',
    username: '@coachsarah',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
    title: 'Certified Performance Coach',
    bio: 'Helping athletes reach their peak. Specialized in plyometrics and explosive power.',
    followers: '25.4k',
    following: '812',
    isVerified: true,
};

export function useUserProfilePage() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    // Use mock data if ID matches our standard mock user, or a fallback
    const userData = id === 'u1' ? MOCK_COACH_SARAH : MOCK_OTHER_USER;

    return {
        id,
        userData,
        handleFollow: () => console.log('Follow', id),
        handleMessage: () => router.push({ pathname: '/messages/[id]', params: { id: id as string } }),
    };
}
