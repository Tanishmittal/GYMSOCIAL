import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ActivityItem } from '@/components/train/activity-item';
import { RoutineCard } from '@/components/train/routine-card';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// --- MOCK DATA ---
const MY_ROUTINES = [
    { id: '1', title: 'Push Day (A)', exercisesCount: 6, lastPerformed: '2 days ago' },
    { id: '2', title: 'Pull Day (A)', exercisesCount: 7, lastPerformed: 'Yesterday' },
    { id: '3', title: 'Legs - Squat Focus', exercisesCount: 5, lastPerformed: '4 days ago' },
    { id: '4', title: 'Full Body Blast', exercisesCount: 8, lastPerformed: '1 week ago' },
];

const RECENT_HISTORY = [
    { id: '1', title: 'Pull Day (A)', date: 'JAN 18', duration: '55 min', volume: '12,500 kg' },
    { id: '2', title: 'Upper Body Power', date: 'JAN 16', duration: '48 min', volume: '8,200 kg' },
    { id: '3', title: 'Push Day (A)', date: 'JAN 15', duration: '62 min', volume: '10,100 kg' },
    { id: '4', title: 'Legs - Squat Focus', date: 'JAN 13', duration: '45 min', volume: '15,400 kg' },
];

export default function TrainScreen() {
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <ThemedView style={styles.container}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header Section */}
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>Train</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>Plan and track your workouts</ThemedText>
                    </View>
                    <TouchableOpacity style={[styles.headerIcon, { backgroundColor: cardColor, borderColor }]}>
                        <Ionicons name="add" size={24} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {/* Quick Start Card */}
                <TouchableOpacity
                    style={[styles.quickStartCard, { backgroundColor: primaryColor }]}
                    onPress={() => router.push('/log-workout')}
                >
                    <View style={styles.quickStartContent}>
                        <View style={styles.quickStartText}>
                            <ThemedText style={styles.quickStartTitle}>Start Empty Workout</ThemedText>
                            <ThemedText style={styles.quickStartSub}>Track as you go without a routine</ThemedText>
                        </View>
                        <View style={styles.quickStartIcon}>
                            <Ionicons name="play" size={24} color={primaryColor} />
                        </View>
                    </View>
                </TouchableOpacity>

                {/* Nutrition Summary Card */}
                <TouchableOpacity
                    style={[styles.nutritionCard, { backgroundColor: cardColor, borderColor }]}
                    onPress={() => router.push('/log-nutrition')}
                >
                    <View style={styles.nutritionHeader}>
                        <View style={styles.nutritionTitleRow}>
                            <Ionicons name="leaf" size={20} color="#12B76A" />
                            <ThemedText style={styles.nutritionTitle}>Daily Nutrition</ThemedText>
                        </View>
                        <ThemedText style={[styles.nutritionMeta, { color: secondaryText }]}>
                            1,050 / 2,500 kcal
                        </ThemedText>
                    </View>
                    <View style={styles.nutritionProgressBase}>
                        <View style={[styles.nutritionProgressFill, { width: '42%', backgroundColor: '#12B76A' }]} />
                    </View>
                    <View style={styles.macroDots}>
                        <View style={styles.macroDotItem}>
                            <View style={[styles.dot, { backgroundColor: '#F04438' }]} />
                            <ThemedText style={styles.macroDotText}>Protein: 124g</ThemedText>
                        </View>
                        <View style={styles.macroDotItem}>
                            <View style={[styles.dot, { backgroundColor: '#7F56D9' }]} />
                            <ThemedText style={styles.macroDotText}>Carbs: 185g</ThemedText>
                        </View>
                        <View style={styles.macroDotItem}>
                            <View style={[styles.dot, { backgroundColor: '#FDB022' }]} />
                            <ThemedText style={styles.macroDotText}>Fats: 52g</ThemedText>
                        </View>
                    </View>
                </TouchableOpacity>

                {/* Routines Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>My Routines</ThemedText>
                        <TouchableOpacity>
                            <ThemedText style={[styles.seeAll, { color: accentColor }]}>SEE ALL</ThemedText>
                        </TouchableOpacity>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.routinesScroll}>
                        {MY_ROUTINES.map((routine) => (
                            <RoutineCard
                                key={routine.id}
                                title={routine.title}
                                exercisesCount={routine.exercisesCount}
                                lastPerformed={routine.lastPerformed}
                            />
                        ))}
                        <TouchableOpacity style={[styles.addRoutineCard, { borderColor: borderColor, borderStyle: 'dashed' }]}>
                            <Ionicons name="plus" size={32} color={secondaryText} />
                            <ThemedText style={{ color: secondaryText, marginTop: 8, fontWeight: '500' }}>New Routine</ThemedText>
                        </TouchableOpacity>
                    </ScrollView>
                </View>

                {/* History Section */}
                <View style={[styles.section, { marginBottom: 100 }]}>
                    <View style={styles.sectionHeader}>
                        <ThemedText style={styles.sectionTitle}>Recent Activity</ThemedText>
                        <TouchableOpacity>
                            <ThemedText style={[styles.seeAll, { color: accentColor }]}>HISTORY</ThemedText>
                        </TouchableOpacity>
                    </View>
                    {RECENT_HISTORY.map((item) => (
                        <ActivityItem
                            key={item.id}
                            title={item.title}
                            date={item.date}
                            duration={item.duration}
                            volume={item.volume}
                        />
                    ))}
                </View>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 10,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
    },
    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickStartCard: {
        margin: 20,
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    quickStartContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    quickStartText: {
        flex: 1,
    },
    quickStartTitle: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    quickStartSub: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 13,
    },
    quickStartIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FFF',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 16,
    },
    nutritionCard: {
        marginHorizontal: 20,
        marginBottom: 20,
        padding: 20,
        borderRadius: 24,
        borderWidth: 1,
    },
    nutritionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    nutritionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    nutritionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    nutritionMeta: {
        fontSize: 13,
        fontWeight: '600',
    },
    nutritionProgressBase: {
        height: 6,
        backgroundColor: '#EAECF0',
        borderRadius: 3,
        marginBottom: 12,
    },
    nutritionProgressFill: {
        height: '100%',
        borderRadius: 3,
    },
    macroDots: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    macroDotItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    macroDotText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#667085',
    },
    section: {

        marginTop: 10,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    seeAll: {
        fontSize: 13,
        fontWeight: 'bold',
        letterSpacing: 0.5,
    },
    routinesScroll: {
        paddingLeft: 20,
        paddingRight: 8,
        paddingBottom: 10,
    },
    addRoutineCard: {
        width: 140,
        height: 160,
        borderRadius: 16,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 20,
    }
});

