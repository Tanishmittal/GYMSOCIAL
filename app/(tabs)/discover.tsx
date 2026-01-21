import { DiscoverPostCard } from '@/components/discover/discover-post-card';
import { FilterChips } from '@/components/discover/filter-chips';
import { GymCard } from '@/components/discover/gym-card';
import { SearchBar } from '@/components/discover/search-bar';
import { SectionHeader } from '@/components/discover/section-header';
import { TrainerCard } from '@/components/discover/trainer-card';
import { UserFollowCard } from '@/components/discover/user-follow-card';
import { WorkoutCard } from '@/components/discover/workout-card';
import { EmptyState } from '@/components/ui/empty-state';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import React, { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import {
    MOCK_TRENDING_POSTS,
    MOCK_WORKOUTS
} from '@/constants/mock-data';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { FollowableUser, Gym, Trainer } from '@/types';
import { useEffect } from 'react';

// Local Configuration
const FILTERS = ['All', 'Gyms', 'Trainers', 'Workouts', 'People', 'Posts'];
const QUICK_INTENTS = ['Today', 'Nearby', 'Online', '$ Friendly'];

export default function DiscoverScreen() {
    const [activeFilter, setActiveFilter] = useState('All');
    const [activeIntent, setActiveIntent] = useState('Today');

    const [gyms, setGyms] = useState<Gym[]>([]);
    const [trainers, setTrainers] = useState<Trainer[]>([]);
    const [suggestedUsers, setSuggestedUsers] = useState<FollowableUser[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDiscoverData = async () => {
            setLoading(true);
            try {
                const [gymsRes, trainersRes, usersRes] = await Promise.all([
                    GymService.getNearbyGyms(5),
                    ProfileService.getFeaturedTrainers(5),
                    ProfileService.getSuggestedUsers(3)
                ]);

                if (gymsRes.data) setGyms(gymsRes.data as unknown as Gym[]);
                if (trainersRes.data) setTrainers(trainersRes.data);
                if (usersRes.data) setSuggestedUsers(usersRes.data);
            } catch (error) {
                console.error('Failed to load discover data:', error);
            } finally {
                setLoading(false);
            }
        };

        loadDiscoverData();
    }, []);

    return (
        <ThemedView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <SearchBar />
                <FlatList
                    horizontal
                    data={QUICK_INTENTS}
                    keyExtractor={(item) => item}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.intentList}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={`Filter by ${item}`}
                            style={[
                                styles.intentChip,
                                activeIntent === item && styles.intentChipActive
                            ]}
                            onPress={() => setActiveIntent(item)}
                            hitSlop={8}
                        >
                            <ThemedText style={[styles.intentChipText, activeIntent === item && styles.intentChipTextActive]}>
                                {item}
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                />
                <FilterChips
                    filters={FILTERS}
                    activeFilter={activeFilter}
                    onSelect={setActiveFilter}
                />

                {(activeFilter === 'All' || activeFilter === 'Gyms') && (
                    <>
                        <SectionHeader title="Trending Near You" onSeeAll={() => { }} />
                        {gyms.length === 0 ? (
                            <EmptyState
                                title="No gyms found"
                                description="Try adjusting time or location filters."
                                actionLabel="Reset filters"
                                onActionPress={() => setActiveFilter('All')}
                            />
                        ) : (
                            <FlatList
                                data={gyms}
                                horizontal={activeFilter === 'All'}
                                showsHorizontalScrollIndicator={false}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => <GymCard gym={item} fullWidth={activeFilter !== 'All'} />}
                                contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                            />
                        )}
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Trainers') && (
                    <>
                        <SectionHeader title="Featured Trainers" onSeeAll={() => { }} actionLabel="View more" />
                        {trainers.length === 0 ? (
                            <EmptyState
                                title="No trainers available"
                                description="Change filters or broaden your search."
                                actionLabel="Reset filters"
                                onActionPress={() => setActiveFilter('All')}
                            />
                        ) : (
                            <FlatList
                                data={trainers}
                                horizontal={activeFilter === 'All'}
                                showsHorizontalScrollIndicator={false}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => <TrainerCard trainer={item} fullWidth={activeFilter !== 'All'} />}
                                contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                            />
                        )}
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'People') && (
                    <>
                        <SectionHeader title="People to Follow" onSeeAll={() => { }} />
                        {suggestedUsers.length === 0 ? (
                            <EmptyState
                                title="No people to show"
                                description="Try switching filters or invite friends."
                                actionLabel="Invite friends"
                                onActionPress={() => { }}
                            />
                        ) : (
                            <FlatList
                                data={suggestedUsers}
                                horizontal={activeFilter === 'All'}
                                showsHorizontalScrollIndicator={false}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => <UserFollowCard user={item} fullWidth={activeFilter !== 'All'} />}
                                contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                            />
                        )}
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Workouts') && (
                    <>
                        <SectionHeader title="Popular Workouts" onSeeAll={() => { }} actionLabel="Explore" />
                        {MOCK_WORKOUTS.length === 0 ? (
                            <EmptyState
                                title="No workouts match"
                                description="Adjust duration or difficulty to see more."
                                actionLabel="Reset filters"
                                onActionPress={() => setActiveFilter('All')}
                            />
                        ) : (
                            <FlatList
                                data={MOCK_WORKOUTS}
                                horizontal={activeFilter === 'All'}
                                showsHorizontalScrollIndicator={false}
                                keyExtractor={(item) => item.id}
                                renderItem={({ item }) => <WorkoutCard workout={item} fullWidth={activeFilter !== 'All'} />}
                                contentContainerStyle={activeFilter === 'All' ? styles.horizontalList : styles.verticalList}
                            />
                        )}
                    </>
                )}

                {(activeFilter === 'All' || activeFilter === 'Posts') && (
                    <>
                        <SectionHeader title="Trending Posts" onSeeAll={() => { }} />
                        {MOCK_TRENDING_POSTS.length === 0 ? (
                            <EmptyState
                                title="No posts yet"
                                description="Follow more people to see trending posts."
                                actionLabel="Find people"
                                onActionPress={() => setActiveFilter('People')}
                            />
                        ) : (
                            <View style={[
                                styles.postsGrid,
                                activeFilter !== 'All' && { flexDirection: 'column' }
                            ]}>
                                {MOCK_TRENDING_POSTS.map((post) => (
                                    <DiscoverPostCard
                                        key={post.id}
                                        post={post}
                                        forceSingleColumn={activeFilter !== 'All'}
                                    />
                                ))}
                            </View>
                        )}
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
    intentList: {
        paddingHorizontal: 16,
        paddingBottom: 8,
        gap: 10,
    },
    intentChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#EAECF0',
        marginRight: 8,
    },
    intentChipActive: {
        backgroundColor: '#101828',
        borderColor: '#101828',
    },
    intentChipText: {
        fontWeight: '600',
    },
    intentChipTextActive: {
        color: '#fff',
    },
});
