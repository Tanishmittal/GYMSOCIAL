import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { DiscoverPostCard } from './_widgets/discover-post-card';
import { FilterChips } from './_widgets/filter-chips';
import { GymCard } from './_widgets/gym-card';
import { PersonCard } from './_widgets/person-card';
import { SearchBar } from './_widgets/search-bar';
import { SectionHeader } from './_widgets/section-header';
import { UserFollowCard } from './_widgets/user-follow-card';
import { WorkoutCard } from './_widgets/workout-card';
import { FILTERS, useDiscoverPage } from './useDiscoverPage';

export function DiscoverPage() {
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const {
        activeFilter,
        setActiveFilter,
        activeIntent,
        setActiveIntent,
        gyms = [],
        trainers = [],
        suggestedUsers = [],
        suggestedPeople = [],
        workouts = [],
        trendingPosts = [],
        searchQuery,
        setSearchQuery,
        searchResults,
        isSearching,
        loading
    } = useDiscoverPage();

    const renderSearchBar = () => (
        <SearchBar
            placeholder={LABELS.DISCOVER.SEARCH_PLACEHOLDER}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
        />
    );

    const renderSearchResults = () => {
        if (!searchQuery.trim()) return null;

        return (
            <View style={styles.searchResultsOverlay}>
                {isSearching ? (
                    <ThemedText style={styles.searchStatus}>Searching...</ThemedText>
                ) : (
                    <ScrollView contentContainerStyle={styles.searchResultContent}>
                        {searchResults.gyms.length > 0 && (
                            <View style={styles.searchSection}>
                                <SectionHeader title="Gyms" />
                                {searchResults.gyms.map(gym => (
                                    <GymCard key={gym.id} gym={gym} fullWidth />
                                ))}
                            </View>
                        )}
                        {searchResults.users.length > 0 && (
                            <View style={styles.searchSection}>
                                <SectionHeader title="Users" />
                                {searchResults.users.map(user => (
                                    <UserFollowCard key={user.id} user={user} fullWidth />
                                ))}
                            </View>
                        )}
                        {searchResults.gyms.length === 0 && searchResults.users.length === 0 && (
                            <EmptyState
                                title="No results found"
                                description={`We couldn't find anything matching "${searchQuery}"`}
                            />
                        )}
                    </ScrollView>
                )}
            </View>
        );
    };

    return (
        <AppShell hideHeaderOnMobile={true}>
            <View style={{ flex: 1 }}>
                {renderSearchBar()}

                <FilterChips
                    filters={FILTERS}
                    activeFilter={activeFilter}
                    onSelect={setActiveFilter}
                />
                {searchQuery.trim() ? (
                    renderSearchResults()
                ) : (
                    <View style={{ flex: 1 }}>
                        {activeFilter === 'All' && (
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {/* Arena Spotlight Banner */}
                                <TouchableOpacity
                                    style={[styles.arenaBanner, { backgroundColor: cardColor, borderColor }]}
                                    onPress={() => router.push('/(tabs)/arena')}
                                    activeOpacity={0.8}
                                >
                                    <View style={[styles.arenaBannerIcon, { backgroundColor: primaryColor }]}>
                                        <IconSymbol name="trophy.fill" size={18} color="#FFFFFF" />
                                    </View>
                                    <View style={{ flex: 1, gap: 2 }}>
                                        <ThemedText style={styles.arenaBannerTitle}>ARENA CHALLENGES & MEETS</ThemedText>
                                        <ThemedText style={styles.arenaBannerSubtitle}>Join active community shreds & local gym competitions</ThemedText>
                                    </View>
                                    <ThemedText style={[styles.arenaBannerCta, { color: primaryColor }]}>Enter →</ThemedText>
                                </TouchableOpacity>

                                <SectionHeader title={LABELS.DISCOVER.TRENDING_NEAR_YOU} onSeeAll={() => setActiveFilter('Gyms')} />
                                <FlatList
                                    data={gyms}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    keyExtractor={(item) => item.id}
                                    renderItem={({ item }) => <GymCard gym={item} />}
                                    contentContainerStyle={styles.horizontalList}
                                />

                                <SectionHeader title="Suggested People" onSeeAll={() => setActiveFilter('People')} />
                                <FlatList
                                    data={suggestedPeople}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    keyExtractor={(item) => item.id}
                                    renderItem={({ item }) => <PersonCard person={item} />}
                                    contentContainerStyle={styles.horizontalList}
                                />

                                <SectionHeader title={LABELS.DISCOVER.POPULAR_WORKOUTS} onSeeAll={() => setActiveFilter('Workouts')} actionLabel="Explore" />
                                <FlatList
                                    data={workouts}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    keyExtractor={(item) => item.id}
                                    renderItem={({ item }) => <WorkoutCard workout={item} />}
                                    contentContainerStyle={styles.horizontalList}
                                />

                                <SectionHeader title={LABELS.DISCOVER.TRENDING_POSTS} onSeeAll={() => setActiveFilter('Posts')} />
                                <View style={styles.postsGrid}>
                                    {trendingPosts.map((post) => (
                                        <DiscoverPostCard
                                            key={post.id}
                                            post={post}
                                            preferredColumns={2}
                                        />
                                    ))}
                                </View>
                                <View style={{ height: 100 }} />
                            </ScrollView>
                        )}

                        {activeFilter === 'Gyms' && (
                            <FlatList
                                data={gyms}
                                keyExtractor={(item) => item.id}
                                ListHeaderComponent={<SectionHeader title={LABELS.DISCOVER.TRENDING_NEAR_YOU} />}
                                renderItem={({ item }) => <GymCard gym={item} fullWidth />}
                                contentContainerStyle={[styles.verticalList, { paddingBottom: 100 }]}
                                ListEmptyComponent={
                                    <EmptyState
                                        title="No gyms found"
                                        description="Try adjusting filters."
                                        actionLabel="Reset"
                                        onActionPress={() => setActiveFilter('All')}
                                    />
                                }
                            />
                        )}



                        {activeFilter === 'People' && (
                            <FlatList
                                data={suggestedPeople}
                                keyExtractor={(item) => item.id}
                                ListHeaderComponent={<SectionHeader title="Suggested People" />}
                                renderItem={({ item }) => <PersonCard person={item} fullWidth />}
                                contentContainerStyle={[styles.verticalList, { paddingBottom: 100 }]}
                                ListEmptyComponent={
                                    <EmptyState title="No suggestions" description="Find friends!" onActionPress={() => setActiveFilter('All')} />
                                }
                            />
                        )}

                        {activeFilter === 'Workouts' && (
                            <FlatList
                                data={workouts}
                                keyExtractor={(item) => item.id}
                                ListHeaderComponent={<SectionHeader title={LABELS.DISCOVER.POPULAR_WORKOUTS} />}
                                renderItem={({ item }) => <WorkoutCard workout={item} fullWidth />}
                                contentContainerStyle={[styles.verticalList, { paddingBottom: 100 }]}
                                ListEmptyComponent={
                                    <EmptyState title="No workouts" description="Try again later." onActionPress={() => setActiveFilter('All')} />
                                }
                            />
                        )}

                        {activeFilter === 'Posts' && (
                            <ScrollView showsVerticalScrollIndicator={false}>
                                <SectionHeader title={LABELS.DISCOVER.TRENDING_POSTS} />
                                <View style={[styles.postsGrid, styles.postsGridThreeColumns]}>
                                    {trendingPosts.map((post) => (
                                        <DiscoverPostCard
                                            key={post.id}
                                            post={post}
                                            preferredColumns={3}
                                        />
                                    ))}
                                </View>
                                <View style={{ height: 100 }} />
                            </ScrollView>
                        )}
                    </View>
                )}
            </View>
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

    searchResultsOverlay: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    searchStatus: {
        padding: 20,
        textAlign: 'center',
        opacity: 0.6,
    },
    searchResultContent: {
        paddingBottom: 40,
    },
    searchSection: {
        marginBottom: 20,
    },
    postsGridThreeColumns: {
        paddingHorizontal: 8,
        gap: 8,
    },
    arenaBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginTop: 8,
        marginBottom: 16,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        gap: 12,
    },
    arenaBannerIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    arenaBannerTitle: {
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    arenaBannerSubtitle: {
        fontSize: 11,
        opacity: 0.7,
        lineHeight: 15,
    },
    arenaBannerCta: {
        fontSize: 12,
        fontWeight: '800',
    },
});
