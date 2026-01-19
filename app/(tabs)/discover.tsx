import { DiscoverPostCard } from '@/components/discover/discover-post-card';
import { FilterChips } from '@/components/discover/filter-chips';
import { GymCard } from '@/components/discover/gym-card';
import { SearchBar } from '@/components/discover/search-bar';
import { SectionHeader } from '@/components/discover/section-header';
import { TrainerCard } from '@/components/discover/trainer-card';
import { UserFollowCard } from '@/components/discover/user-follow-card';
import { WorkoutCard } from '@/components/discover/workout-card';
import { ThemedView } from '@/components/ui/themed-view';
import { FollowableUser, Gym, Post, Trainer, Workout } from '@/types';
import React, { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

// Sample Data
const FILTERS = ['All', 'Gyms', 'Trainers', 'Workouts', 'People', 'Posts'];

const GYMS: Gym[] = [
    { id: 'g1', name: 'Iron Empire Fitness', imageUrl: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800', badge: 'HIGH ENERGY', rating: 4.9, distance: '0.8 miles', tags: ['HIIT', 'Crossfit', 'Sauna'] },
    { id: 'g2', name: 'Zenith Yoga', imageUrl: 'https://images.unsplash.com/photo-1545208393-216c7ad81635?w=800', badge: 'QUIET', rating: 4.8, distance: '1.4 miles', tags: ['Yoga', 'Meditation'] },
    { id: 'g3', name: 'Power House', imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800', rating: 4.7, distance: '2.1 miles', tags: ['Bodybuilding', 'Powerlifting'] },
];

const TRAINERS: Trainer[] = [
    { id: 't1', name: 'Alex Rivera', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400', specialty: 'Strength Coach', rating: 5.0 },
    { id: 't2', name: 'Maya Sun', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400', specialty: 'Mobility Expert', rating: 4.9 },
    { id: 't3', name: 'David C.', avatar: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=400', specialty: 'HIIT Trainer', rating: 4.7 },
];

const SUGGESTED_USERS: FollowableUser[] = [
    { id: 'u10', name: 'Leo Fitness', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400', mutualCount: 12 },
    { id: 'u11', name: 'Sarah Strong', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e16fd9c?w=400', mutualCount: 8 },
    { id: 'u12', name: 'Marc Muscle', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400', mutualCount: 15 },
];

const WORKOUTS: Workout[] = [
    { id: 'w1', title: 'Full Body HIIT', imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800', duration: '45 min', difficulty: 'Advanced' },
    { id: 'w2', title: 'Power Lifting', imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800', duration: '60 min', difficulty: 'Pro' },
    { id: 'w3', title: 'Morning Flow', imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800', duration: '30 min', difficulty: 'Beginner' },
    { id: 'w4', title: 'Upper Body Blast', imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800', duration: '40 min', difficulty: 'Intermediate' },
];

const TRENDING_POSTS: Post[] = [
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
    {
        id: 'p3',
        userId: 'u3',
        user: { id: 'u3', name: 'Leo Fit', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' },
        timeAgo: '5h',
        imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=800',
        likesCount: 89,
        commentsCount: 12,
        content: 'Leg Day'
    },
    {
        id: 'p4',
        userId: 'u4',
        user: { id: 'u4', name: 'Marc Muscle', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200' },
        timeAgo: '6h',
        imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=800',
        likesCount: 156,
        commentsCount: 28,
        content: 'Chest Gains'
    },
];

export default function DiscoverScreen() {
    const [activeFilter, setActiveFilter] = useState('All');
    const { width } = useWindowDimensions();

    return (
        <ThemedView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <SearchBar />
                <FilterChips
                    filters={FILTERS}
                    activeFilter={activeFilter}
                    onSelect={setActiveFilter}
                />

                {(activeFilter === 'All' || activeFilter === 'Gyms') && (
                    <>
                        <SectionHeader title="Trending Near You" onSeeAll={() => { }} />
                        <FlatList
                            data={GYMS}
                            horizontal={activeFilter === 'All'}
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => <GymCard gym={item} fullWidth={activeFilter !== 'All'} />}
                            contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                        />
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Trainers') && (
                    <>
                        <SectionHeader title="Featured Trainers" onSeeAll={() => { }} actionLabel="View more" />
                        <FlatList
                            data={TRAINERS}
                            horizontal={activeFilter === 'All'}
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => <TrainerCard trainer={item} fullWidth={activeFilter !== 'All'} />}
                            contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                        />
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'People') && (
                    <>
                        <SectionHeader title="People to Follow" onSeeAll={() => { }} />
                        <FlatList
                            data={SUGGESTED_USERS}
                            horizontal={activeFilter === 'All'}
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => <UserFollowCard user={item} fullWidth={activeFilter !== 'All'} />}
                            contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                        />
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Workouts') && (
                    <>
                        <SectionHeader title="Popular Workouts" onSeeAll={() => { }} actionLabel="Explore" />
                        <FlatList
                            data={WORKOUTS}
                            horizontal={activeFilter === 'All'}
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => <WorkoutCard workout={item} fullWidth={activeFilter !== 'All'} />}
                            contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                        />
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Posts') && (
                    <>
                        <SectionHeader title="Trending Posts" onSeeAll={() => { }} />
                        <View style={[
                            styles.postsGrid,
                            activeFilter !== 'All' && { flexDirection: 'column' }
                        ]}>
                            {TRENDING_POSTS.map((post) => (
                                <DiscoverPostCard
                                    key={post.id}
                                    post={post}
                                    forceSingleColumn={activeFilter !== 'All'}
                                />
                            ))}
                        </View>
                    </>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    horizontalList: {
        paddingHorizontal: 16,
    },
    verticalList: {
        paddingHorizontal: 16,
    },
    postsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        gap: 16,
        justifyContent: 'flex-start',
    },
});
