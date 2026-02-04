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
            if (!q) return;
            setLoading(true);

            const [gymsRes, trainersRes, peopleRes, workoutsRes] = await Promise.all([
                GymService.searchGyms(q),
                ProfileService.getFeaturedTrainers(10),
                ProfileService.searchUsers(q),
                FitnessService.getPopularWorkouts(10),
            ]);

            setResults({
                gyms: gymsRes.data || [],
                trainers: trainersRes.data || [],
                people: peopleRes.data || [],
                workouts: workoutsRes.data || [],
            });
            setLoading(false);
        };

        fetchResults();
    }, [q]);

    const totalResults =
        results.gyms.length +
        results.trainers.length +
        results.people.length +
        results.workouts.length;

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
            ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
                    {totalResults === 0 ? (
                        <View style={styles.emptyState}>
                            <ThemedText style={styles.emptyTitle}>No results found</ThemedText>
                            <ThemedText style={[styles.emptyText, { color: secondaryColor }]}>
                                Try a different search term
                            </ThemedText>
                        </View>
                    ) : (
                        <>
                            {/* Gyms Section */}
                            {(activeTab === 'All' || activeTab === 'Gyms') && results.gyms.length > 0 && (
                                <View style={styles.section}>
                                    <ThemedText style={styles.sectionTitle}>Gyms</ThemedText>
                                    {results.gyms.map((gym) => (
                                        <GymCard key={gym.id} gym={gym} />
                                    ))}
                                </View>
                            )}

                            {/* Trainers Section */}
                            {(activeTab === 'All' || activeTab === 'Trainers') && results.trainers.length > 0 && (
                                <View style={styles.section}>
                                    <ThemedText style={styles.sectionTitle}>Trainers</ThemedText>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        {results.trainers.map((trainer) => (
                                            <TrainerCard key={trainer.id} trainer={trainer} />
                                        ))}
                                    </ScrollView>
                                </View>
                            )}

                            {/* People Section */}
                            {(activeTab === 'All' || activeTab === 'People') && results.people.length > 0 && (
                                <View style={styles.section}>
                                    <ThemedText style={styles.sectionTitle}>People</ThemedText>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        {results.people.map((user: any) => (
                                            <UserFollowCard
                                                key={user.id}
                                                user={{
                                                    id: user.id,
                                                    name: user.full_name || user.username || 'User',
                                                    avatar: user.avatar_url || '',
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
                                    <ThemedText style={styles.sectionTitle}>Workouts</ThemedText>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        {results.workouts.map((workout) => (
                                            <WorkoutCard key={workout.id} workout={workout} />
                                        ))}
                                    </ScrollView>
                                </View>
                            )}
                        </>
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
