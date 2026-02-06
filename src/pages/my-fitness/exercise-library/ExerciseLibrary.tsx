import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Exercise, FitnessTrackingService } from '@/services/fitness-tracking.service';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    StyleSheet,
    TextInput,
    View
} from 'react-native';

const CATEGORIES = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Cardio'];

export function ExerciseLibrary() {
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    useEffect(() => {
        loadExercises();
    }, []);

    const loadExercises = async () => {
        setLoading(true);
        const { data, error } = await FitnessTrackingService.getExercises();
        if (data) {
            setExercises(data);
        }
        setLoading(false);
    };

    const filteredExercises = exercises.filter(ex => {
        const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || ex.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const renderExerciseItem = ({ item }: { item: Exercise }) => (
        <Pressable
            style={[styles.exerciseCard, { backgroundColor: cardBg, borderColor }]}
            onPress={() => {/* Navigate to Exercise Details */ }}
        >
            <View style={styles.cardHeader}>
                <ThemedText style={styles.exerciseName}>{item.name}</ThemedText>
                <View style={[styles.categoryBadge, { backgroundColor: primaryColor + '20' }]}>
                    <ThemedText style={[styles.categoryText, { color: primaryColor }]}>{item.category}</ThemedText>
                </View>
            </View>

            <ThemedText style={[styles.muscleText, { color: secondaryText }]}>
                {item.muscles_worked?.join(', ') || item.target_muscle || 'General'}
            </ThemedText>

            <View style={styles.cardFooter}>
                <View style={styles.equipmentInfo}>
                    <IconSymbol name="dumbbell.fill" size={14} color={secondaryText} />
                    <ThemedText style={[styles.equipmentText, { color: secondaryText }]}>
                        {item.equipment || 'None'}
                    </ThemedText>
                </View>
                <IconSymbol name="chevron.right" size={16} color={secondaryText} />
            </View>
        </Pressable>
    );

    return (
        <View style={styles.container}>
            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: cardBg, borderColor }]}>
                <IconSymbol name="magnifyingglass" size={20} color={secondaryText} />
                <TextInput
                    style={[styles.searchInput, { color: useThemeColor({}, 'text') }]}
                    placeholder="Search exercises..."
                    placeholderTextColor={secondaryText}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                />
            </View>

            {/* Category Filter */}
            <View style={styles.filterWrapper}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={CATEGORIES}
                    renderItem={({ item }) => (
                        <Pressable
                            style={[
                                styles.categoryBtn,
                                selectedCategory === item && { backgroundColor: primaryColor }
                            ]}
                            onPress={() => setSelectedCategory(item)}
                        >
                            <ThemedText style={[
                                styles.categoryBtnText,
                                selectedCategory === item && { color: '#FFF' }
                            ]}>
                                {item}
                            </ThemedText>
                        </Pressable>
                    )}
                    keyExtractor={item => item}
                    contentContainerStyle={styles.filterList}
                />
            </View>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator color={primaryColor} />
                </View>
            ) : (
                <FlatList
                    data={filteredExercises}
                    renderItem={renderExerciseItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <ThemedText style={{ color: secondaryText }}>No exercises found</ThemedText>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 16,
    },
    filterWrapper: {
        marginBottom: 16,
    },
    filterList: {
        gap: 8,
    },
    categoryBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    categoryBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
    exerciseCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    exerciseName: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    categoryBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    categoryText: {
        fontSize: 10,
        fontWeight: '900',
    },
    muscleText: {
        fontSize: 12,
        marginBottom: 12,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    equipmentInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    equipmentText: {
        fontSize: 12,
        fontWeight: '600',
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
    },
    listContent: {
        paddingBottom: 20,
    },
});
