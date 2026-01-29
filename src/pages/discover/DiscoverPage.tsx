import { EmptyState } from '@/elements/empty-state';
import { ThemedText } from '@/elements/themed-text';
import { AppShell } from '@/layouts/AppShell';
import { DiscoverPostCard } from '@/widgets/discover/discover-post-card';
import { FilterChips } from '@/widgets/discover/filter-chips';
import { GymCard } from '@/widgets/discover/gym-card';
import { SearchBar } from '@/widgets/discover/search-bar';
import { SectionHeader } from '@/widgets/discover/section-header';
import { TrainerCard } from '@/widgets/discover/trainer-card';
import { UserFollowCard } from '@/widgets/discover/user-follow-card';
import { WorkoutCard } from '@/widgets/discover/workout-card';
import React from 'react';
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { FILTERS, QUICK_INTENTS, useDiscoverPage } from './useDiscoverPage';

export function DiscoverPage() {
    const {
        activeFilter,
        setActiveFilter,
        activeIntent,
        setActiveIntent,
        gyms,
        trainers,
        suggestedUsers,
        workouts,
        trendingPosts,
        loading
    } = useDiscoverPage();

    return (
        <AppShell>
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
                        <SectionHeader title="Trending Near You" onSeeAll={() => setActiveFilter('Gyms')} />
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
                        <SectionHeader title="Featured Trainers" onSeeAll={() => setActiveFilter('Trainers')} actionLabel="View more" />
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
                        <SectionHeader title="People to Follow" onSeeAll={() => setActiveFilter('People')} />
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
                        <SectionHeader title="Popular Workouts" onSeeAll={() => setActiveFilter('Workouts')} actionLabel="Explore" />
                        {workouts.length === 0 ? (
                            <EmptyState
                                title="No workouts match"
                                description="Adjust duration or difficulty to see more."
                                actionLabel="Reset filters"
                                onActionPress={() => setActiveFilter('All')}
                            />
                        ) : (
                            <FlatList
                                data={workouts}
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
                        <SectionHeader title="Trending Posts" onSeeAll={() => setActiveFilter('Posts')} />
                        {trendingPosts.length === 0 ? (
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
                                {trendingPosts.map((post) => (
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
        </AppShell>
    );
}

const styles = StyleSheet.create({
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
