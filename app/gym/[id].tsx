import { GymProfileContent } from '@/components/gymProfile/gym-profile-content';
import { MainLayout } from '@/components/navigation/MainLayout';
import React from 'react';
import { StyleSheet } from 'react-native';

// Mock Data
const GYM_DATA = {
    id: '1',
    name: 'Iron Peak Fitness',
    location: 'Downtown Los Angeles, CA',
    rating: 4.9,
    logoUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop',
    headerUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=80&w=1000&auto=format&fit=crop',
    followers: '12k',
    classesCount: 45,
    access: '24/7',
    about: 'Iron Peak Fitness is Los Angeles\' premier destination for elite performance. We specialize in functional strength, high-intensity conditioning, and community-driven results. Our 15,000 sq ft facility features world-class equipment and professional recovery zones.',
    gallery: [
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400',
        'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400',
        'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400',
        'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?w=400',
    ],
    trainers: [
        { id: '1', name: 'Sarah J.', avatar: 'https://i.pravatar.cc/150?u=sarah', specialty: 'HIIT', rating: 4.9 },
        { id: '2', name: 'Marcus V.', avatar: 'https://i.pravatar.cc/150?u=marcus', specialty: 'Strength', rating: 4.8 },
        { id: '3', name: 'Elena R.', avatar: 'https://i.pravatar.cc/150?u=elena', specialty: 'Yoga', rating: 5.0 },
    ],
    pricing: [
        { id: '1', title: 'Day Pass', price: '$15', period: 'day', features: ['All-day access', 'Locker access'] },
        { id: '2', title: 'Monthly', price: '$99', period: 'month', features: ['Unlimited classes', 'Full recovery access'], isPopular: true },
        { id: '3', title: 'Yearly', price: '$150', period: 'year', features: ['Full access', 'Guest passes', 'Nutrition plan'] },
    ],
    classes: [
        { id: '1', time: '08:00', ampm: 'AM', title: 'Zen Yoga Flow', instructor: 'Elena R.', duration: '60 min' },
        { id: '2', time: '05:30', ampm: 'PM', title: 'Power CrossFit', instructor: 'David K.', duration: '45 min' },
    ],
    amenities: [
        { id: '1', name: 'Sauna', icon: 'hot-tub' },
        { id: '2', name: 'Juice Bar', icon: 'local-bar' },
        { id: '3', name: 'Showers', icon: 'shower' },
        { id: '4', name: 'WiFi', icon: 'wifi' },
        { id: '5', name: 'Pool', icon: 'pool' },
        { id: '6', name: 'Boxing', icon: 'fitness-center' },
    ],
    equipment: [
        { id: '1', name: 'Squat Racks', count: 'x8' },
        { id: '2', name: 'Olympic Platforms', count: 'x4' },
        { id: '3', name: 'Rogue Barbells', count: 'x20' },
        { id: '4', name: 'Dumbbells', count: 'Up to 150lb' },
    ],
    events: [
        { id: '1', title: 'Olympic Lifting Workshop', date: 'SAT, OCT 12', imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=600' },
    ],
    reviews: [
        { id: '1', userName: 'Alex Rivera', userAvatar: 'https://i.pravatar.cc/150?u=alex', rating: 5, comment: 'Best gym in DTLA. The equipment is always clean and the community is super supportive.', date: '2 days ago' },
    ],
    faqs: [
        { id: '1', question: 'Is there free parking?', answer: 'Yes, we have a dedicated parking structure for members with 2 hours of validation.' },
        { id: '2', question: 'Do you provide towels?', answer: 'Complimentary sweat and shower towels are provided to all members and day pass holders.' },
    ]
};

export default function GymProfileScreen() {
    return (
        <MainLayout hideHeaderOnMobile={true}>
            <GymProfileContent data={GYM_DATA} />
        </MainLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
