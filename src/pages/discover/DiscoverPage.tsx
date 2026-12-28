import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { FlatList, RefreshControl, ScrollView, StyleSheet, useColorScheme, View } from 'react-native';
import { DiscoverPostCard } from './_widgets/discover-post-card';
import { DiscoverSkeleton } from './_widgets/discover-skeleton';
import { FilterChips } from './_widgets/filter-chips';
import { GymCard } from './_widgets/gym-card';
import { HeroSpotlight } from './_widgets/hero-spotlight';
import { PersonCard } from './_widgets/person-card';
import { SearchBar } from './_widgets/search-bar';
import { SectionHeader } from './_widgets/section-header';
import { WorkoutCard } from './_widgets/workout-card';
import { FILTERS, useDiscoverPage } from './useDiscoverPage';

export function DiscoverPage() {
    const isDark = useColorScheme() === 'dark';
    const accentColor = useThemeColor({}, 'accent');

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFill,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    const {
        activeFilter,
        setActiveFilter,
        gyms = [],
        suggestedPeople = [],
        workouts = [],
        trendingPosts = [],
        featuredEvent,
        followingIds,
        toggleFollow,
        searchQuery,
        setSearchQuery,
        searchResults,
        isSearching,
        searchFailed,
        retrySearch,
        loading,
        isRefreshing,
        refresh,
    } = useDiscoverPage();

    const topRatedGyms = gyms.filter((gym) => {
        const rating = Number(gym.rating);
        return Number.isFinite(rating) && rating > 0;
    });
    const featuredGyms = topRatedGyms.length > 0 ? topRatedGyms : gyms;
    const gymSectionTitle = topRatedGyms.length > 0
        ? LABELS.DISCOVER.TOP_RATED_GYMS
        : LABELS.DISCOVER.NEARBY_GYMS;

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
                ) : searchFailed ? (
                    <ThemedText accessibilityRole="button" onPress={retrySearch} style={styles.searchStatus}>
                        Could not load search results. Tap to retry.
                    </ThemedText>
                ) : (
                    <ScrollView contentContainerStyle={styles.searchResultContent} keyboardShouldPersistTaps="handled">
                        {searchResults.gyms.length > 0 && (
                            <View style={styles.searchSection}>
                                <SectionHeader title="Gyms" />
                                {searchResults.gyms.map((gym) => (
                                    <GymCard key={gym.id} gym={gym} fullWidth />
                                ))}
                            </View>
                        )}
                        {searchResults.users.length > 0 && (
                            <View style={styles.searchSection}>
                                <SectionHeader title="Athletes & Coaches" />
                                {searchResults.users.map((user) => (
                                    <PersonCard
                                        key={user.id}
                                        person={user as any}
                                        fullWidth
                                        isFollowing={followingIds.has(user.id)}
                                        onToggleFollow={toggleFollow}
                                    />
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

    const hasAnyExploreData = Boolean(featuredEvent) || gyms.length > 0 || suggestedPeople.length > 0 || workouts.length > 0 || trendingPosts.length > 0;

    return (
        <AppShell hideHeaderOnMobile={true} background={backgroundLayer}>
            <View style={{ flex: 1 }}>
                {renderSearchBar()}

                <FilterChips
                    filters={FILTERS}
                    activeFilter={activeFilter}
                    onSelect={setActiveFilter}
                />

                {searchQuery.trim() ? (
                    renderSearchResults()
                ) : loading && !isRefreshing ? (
                    <DiscoverSkeleton />
                ) : (
                    <View style={{ flex: 1 }}>
                        {activeFilter === 'All' && (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={refresh}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                    />
                                }
                            >

                                {featuredEvent && (
                                    <HeroSpotlight
                                        category="UPCOMING EVENT"
                                        title={featuredEvent.title}
                                        subtitle={featuredEvent.description}
                                        participantsCount={featuredEvent.attendeeCount}
                                        eventId={featuredEvent.id}
                                    />
                                )}

                                {gyms.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title={gymSectionTitle}
                                            onSeeAll={() => setActiveFilter('Gyms')}
                                        />
                                        <FlatList
                                            data={featuredGyms}
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            keyExtractor={(item) => item.id}
                                            renderItem={({ item }) => <GymCard gym={item} />}
                                            contentContainerStyle={styles.horizontalList}
                                        />
                                    </>
                                )}

                                {suggestedPeople.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title="Suggested People"
                                            onSeeAll={() => setActiveFilter('People')}
                                        />
                                        <FlatList
                                            data={suggestedPeople}
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            keyExtractor={(item) => item.id}
                                            renderItem={({ item }) => (
                                                <PersonCard
                                                    person={item}
                                                    isFollowing={followingIds.has(item.id)}
                                                    onToggleFollow={toggleFollow}
                                                />
                                            )}
                                            contentContainerStyle={styles.horizontalList}
                                        />
                                    </>
                                )}

                                {workouts.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title={LABELS.DISCOVER.POPULAR_WORKOUTS}
                                            onSeeAll={() => setActiveFilter('Workouts')}
                                            actionLabel="Explore"
                                        />
                                        <FlatList
                                            data={workouts}
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            keyExtractor={(item) => item.id}
                                            renderItem={({ item }) => <WorkoutCard workout={item} />}
                                            contentContainerStyle={styles.horizontalList}
                                        />
                                    </>
                                )}

                                {trendingPosts.length > 0 && (
                                    <>
                                        <SectionHeader
                                            title={LABELS.DISCOVER.TRENDING_POSTS}
                                            onSeeAll={() => setActiveFilter('Posts')}
                                        />
                                        <View style={styles.postsGrid}>
                                            {trendingPosts.map((post) => (
                                                <DiscoverPostCard
                                                    key={post.id}
                                                    post={post}
                                                    preferredColumns={2}
                                                />
                                            ))}
                                        </View>
                                    </>
                                )}

                                {!hasAnyExploreData && (
                                    <View style={{ paddingTop: 40, paddingHorizontal: 16 }}>
                                        <EmptyState
                                            title="No trending content yet"
                                            description="Check back soon for new gyms, workouts, and athletes."
                                            actionLabel="Refresh Feed"
                                            onActionPress={refresh}
                                        />
                                    </View>
                                )}

                                <View style={{ height: 100 }} />
                            </ScrollView>
                        )}

                        {activeFilter === 'Gyms' && (
                            <FlatList
                                data={gyms}
                                keyExtractor={(item) => item.id}
                                ListHeaderComponent={<SectionHeader title={LABELS.DISCOVER.NEARBY_GYMS} />}
                                renderItem={({ item }) => <GymCard gym={item} fullWidth />}
                                contentContainerStyle={[styles.verticalList, { paddingBottom: 100 }]}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={refresh}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                    />
                                }
                                ListEmptyComponent={
                                    <EmptyState
                                        title="No gyms found"
                                        description="No gyms are listed yet."
                                        actionLabel="Explore All"
                                        onActionPress={() => setActiveFilter('All')}
                                    />
                                }
                            />
                        )}

                        {activeFilter === 'People' && (
                            <FlatList
                                data={suggestedPeople}
                                keyExtractor={(item) => item.id}
                                ListHeaderComponent={<SectionHeader title="Suggested Athletes & Coaches" />}
                                renderItem={({ item }) => (
                                    <PersonCard
                                        person={item}
                                        fullWidth
                                        isFollowing={followingIds.has(item.id)}
                                        onToggleFollow={toggleFollow}
                                    />
                                )}
                                contentContainerStyle={[styles.verticalList, { paddingBottom: 100 }]}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={refresh}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                    />
                                }
                                ListEmptyComponent={
                                    <EmptyState
                                        title="No athlete suggestions"
                                        description="Connect with more friends to see personalized recommendations."
                                        actionLabel="Back to Discover"
                                        onActionPress={() => setActiveFilter('All')}
                                    />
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
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={refresh}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                    />
                                }
                                ListEmptyComponent={
                                    <EmptyState
                                        title="No public routines"
                                        description="No public workouts have been shared yet."
                                        actionLabel="Back to Discover"
                                        onActionPress={() => setActiveFilter('All')}
                                    />
                                }
                            />
                        )}

                        {activeFilter === 'Posts' && (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                refreshControl={
                                    <RefreshControl
                                        refreshing={isRefreshing}
                                        onRefresh={refresh}
                                        tintColor={accentColor}
                                        colors={[accentColor]}
                                    />
                                }
                            >
                                <SectionHeader title={LABELS.DISCOVER.TRENDING_POSTS} />
                                {trendingPosts.length > 0 ? (
                                    <View style={[styles.postsGrid, styles.postsGridThreeColumns]}>
                                        {trendingPosts.map((post) => (
                                            <DiscoverPostCard
                                                key={post.id}
                                                post={post}
                                                preferredColumns={3}
                                            />
                                        ))}
                                    </View>
                                ) : (
                                    <EmptyState
                                        title="No trending posts"
                                        description="Be the first to post a workout snapshot!"
                                        actionLabel="Refresh"
                                        onActionPress={refresh}
                                    />
                                )}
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
        paddingBottom: 8,
    },
    verticalList: {
        paddingHorizontal: 16,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    postsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        gap: 12,
        justifyContent: 'flex-start',
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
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
        paddingHorizontal: 16,
        paddingBottom: 40,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    searchSection: {
        marginBottom: 20,
    },
    postsGridThreeColumns: {
        paddingHorizontal: 8,
        gap: 8,
    },
});

