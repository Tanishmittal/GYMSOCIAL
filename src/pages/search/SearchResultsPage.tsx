import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymCard } from '@/pages/discover/_widgets/gym-card';
import { TrainerCard } from '@/pages/discover/_widgets/trainer-card';
import { UserFollowCard } from '@/pages/discover/_widgets/user-follow-card';
import { WorkoutCard } from '@/pages/discover/_widgets/workout-card';
import { FitnessService } from '@/services/fitness.service';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

type FilterTab = 'All' | 'Gyms' | 'Trainers' | 'People' | 'Workouts';
const TABS: FilterTab[] = ['All', 'Gyms', 'Trainers', 'People', 'Workouts'];

interface SearchResults {
    gyms: any[];
    trainers: any[];
    people: any[];
    workouts: any[];
}

export function SearchResultsPage() {
    const router = useRouter();
    const { q } = useLocalSearchParams<{ q: string }>();
    const [activeTab, setActiveTab] = useState<FilterTab>('All');
    const [loading, setLoading] = useState(true);
    const [results, setResults] = useState<SearchResults>({
        gyms: [],
        trainers: [],
        people: [],
        workouts: [],
    });

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    useEffect(() => {
        const fetchResults = async () => {
            if (!q || !q.trim()) {
                setLoading(false);
                return;
            }
            setLoading(true);

            try {
                const normalizedQ = q.trim().toLowerCase();
                const [gymsRes, trainersRes, peopleRes, workoutsRes] = await Promise.all([
                    GymService.searchGyms(q.trim()),
                    ProfileService.getFeaturedTrainers(undefined, 20),
                    ProfileService.searchUsers(q.trim()),
                    FitnessService.getPopularWorkouts(20),
                ]);

                const filteredTrainers = (trainersRes.data || []).filter((t: any) =>
                    t.name?.toLowerCase().includes(normalizedQ) ||
                    t.specialty?.toLowerCase().includes(normalizedQ) ||
                    t.bio?.toLowerCase().includes(normalizedQ)
                );

                const filteredWorkouts = (workoutsRes.data || []).filter((w: any) =>
                    w.title?.toLowerCase().includes(normalizedQ) ||
                    w.description?.toLowerCase().includes(normalizedQ) ||
                    w.category?.toLowerCase().includes(normalizedQ)
                );

                setResults({
                    gyms: gymsRes.data || [],
                    trainers: filteredTrainers,
                    people: peopleRes.data || [],
                    workouts: filteredWorkouts,
                });
            } catch (err) {
                console.error('Search failed:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [q]);

    const hasResults =
        (activeTab === 'All' && (results.gyms.length > 0 || results.trainers.length > 0 || results.people.length > 0 || results.workouts.length > 0)) ||
        (activeTab === 'Gyms' && results.gyms.length > 0) ||
        (activeTab === 'Trainers' && results.trainers.length > 0) ||
        (activeTab === 'People' && results.people.length > 0) ||
        (activeTab === 'Workouts' && results.workouts.length > 0);

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title={`Search: "${q || ''}"`}
                leftAction={{ icon: 'chevron.left', onPress: () => router.back() }}
            />

            {/* Filter Tabs */}
            <View style={styles.tabsContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
                    {TABS.map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            style={[
                                styles.tab,
                                { backgroundColor: activeTab === tab ? primaryColor : cardBg, borderColor }
                            ]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <ThemedText style={[
                                styles.tabText,
                                { color: activeTab === tab ? '#fff' : textColor }
                            ]}>
                                {tab}
                            </ThemedText>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {loading ? (
                <View style={styles.loading}>
                    <ActivityIndicator size="large" color={primaryColor} />
                </View>
            ) : !hasResults ? (
                <View style={styles.emptyState}>
                    <ThemedText style={styles.emptyTitle}>No Results Found</ThemedText>
                    <ThemedText style={[styles.emptyText, { color: secondaryColor }]}>
                        We couldn&apos;t find any {activeTab === 'All' ? 'matches' : activeTab.toLowerCase()} for &quot;{q}&quot;.
                    </ThemedText>
                </View>
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                    {/* Gyms Section */}
                    {(activeTab === 'All' || activeTab === 'Gyms') && results.gyms.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>Gyms ({results.gyms.length})</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {results.gyms.map((gym: any) => (
                                    <GymCard key={gym.id} gym={gym} />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* Trainers Section */}
                    {(activeTab === 'All' || activeTab === 'Trainers') && results.trainers.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>Trainers ({results.trainers.length})</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {results.trainers.map((trainer: any) => (
                                    <TrainerCard key={trainer.id} trainer={trainer} />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* People Section */}
                    {(activeTab === 'All' || activeTab === 'People') && results.people.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>People ({results.people.length})</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {results.people.map((user: any) => (
                                    <UserFollowCard
                                        key={user.id}
                                        user={{
                                            id: user.id,
                                            name: user.full_name || user.username || 'User',
                                            avatar: user.avatar_url || '',
                                            isTrainer: user.is_trainer ?? false,
                                            mutualCount: 0
                                        }}
                                    />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    {/* Workouts Section */}
                    {(activeTab === 'All' || activeTab === 'Workouts') && results.workouts.length > 0 && (
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>Workouts ({results.workouts.length})</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {results.workouts.map((workout: any) => (
                                    <WorkoutCard key={workout.id} workout={workout} />
                                ))}
                            </ScrollView>
                        </View>
                    )}
                </ScrollView>
            )}
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabsContainer: {
        paddingVertical: 12,
    },
    tabs: {
        paddingHorizontal: 16,
        gap: 8,
    },
    tab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
    },
    loading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 16,
        paddingBottom: 40,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 12,
    },
});
