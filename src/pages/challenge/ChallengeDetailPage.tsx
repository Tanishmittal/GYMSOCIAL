import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

// Mock challenge data
const MOCK_CHALLENGE = {
    id: '1',
    title: '30-Day Squat Challenge',
    description: 'Build stronger legs with our progressive squat challenge. Start with 20 squats on day 1 and work your way up to 100 by day 30!',
    icon: 'dumbbell.fill' as IconSymbolName,
    color: '#FF6B6B',
    progress: 18,
    total: 30,
    startDate: 'Jan 1, 2025',
    endDate: 'Jan 30, 2025',
    rules: [
        'Complete the required squats each day',
        'Rest days are not allowed (light squats count!)',
        'Post your progress to earn bonus points',
        'Tag #30DaySquat in your posts',
    ],
    leaderboard: [
        { rank: 1, name: 'Mike Chen', avatar: 'https://i.pravatar.cc/100?img=11', progress: 30 },
        { rank: 2, name: 'Sarah Jones', avatar: 'https://i.pravatar.cc/100?img=12', progress: 28 },
        { rank: 3, name: 'Alex Kim', avatar: 'https://i.pravatar.cc/100?img=13', progress: 25 },
        { rank: 4, name: 'You', avatar: 'https://i.pravatar.cc/100?img=14', progress: 18, isCurrentUser: true },
        { rank: 5, name: 'Jordan Lee', avatar: 'https://i.pravatar.cc/100?img=15', progress: 15 },
    ],
    participants: 1247,
};

export function ChallengeDetailPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    const challenge = MOCK_CHALLENGE;
    const progressPercent = (challenge.progress / challenge.total) * 100;

    const handleLeaveChallenge = () => {
        // TODO: Call service to leave challenge
        router.back();
    };

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Challenge"
                leftAction={{ icon: 'chevron.left', onPress: () => router.back() }}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Header Card */}
                <View style={[styles.headerCard, { backgroundColor: challenge.color + '15' }]}>
                    <View style={[styles.iconCircle, { backgroundColor: challenge.color + '30' }]}>
                        <IconSymbol name={challenge.icon} size={32} color={challenge.color} />
                    </View>
                    <ThemedText style={styles.title}>{challenge.title}</ThemedText>
                    <ThemedText style={[styles.participants, { color: secondaryColor }]}>
                        {challenge.participants.toLocaleString()} participants
                    </ThemedText>
                </View>

                {/* Progress Section */}
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <ThemedText style={styles.sectionTitle}>Your Progress</ThemedText>
                    <View style={styles.progressRow}>
                        <ThemedText style={styles.progressValue}>
                            Day {challenge.progress}
                        </ThemedText>
                        <ThemedText style={[styles.progressTotal, { color: secondaryColor }]}>
                            of {challenge.total}
                        </ThemedText>
                    </View>
                    <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
                        <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: challenge.color }]} />
                    </View>
                    <ThemedText style={[styles.dateRange, { color: secondaryColor }]}>
                        {challenge.startDate} - {challenge.endDate}
                    </ThemedText>
                </View>

                {/* Description */}
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <ThemedText style={styles.sectionTitle}>About</ThemedText>
                    <ThemedText style={[styles.description, { color: secondaryColor }]}>
                        {challenge.description}
                    </ThemedText>
                </View>

                {/* Rules */}
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <ThemedText style={styles.sectionTitle}>Rules</ThemedText>
                    {challenge.rules.map((rule, index) => (
                        <View key={index} style={styles.ruleRow}>
                            <IconSymbol name="checkmark.circle.fill" size={18} color={challenge.color} />
                            <ThemedText style={styles.ruleText}>{rule}</ThemedText>
                        </View>
                    ))}
                </View>

                {/* Leaderboard */}
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <ThemedText style={styles.sectionTitle}>Leaderboard</ThemedText>
                    {challenge.leaderboard.map((user) => (
                        <View
                            key={user.rank}
                            style={[
                                styles.leaderboardRow,
                                user.isCurrentUser && { backgroundColor: challenge.color + '10' }
                            ]}
                        >
                            <ThemedText style={[
                                styles.rank,
                                user.rank <= 3 && { color: challenge.color }
                            ]}>
                                #{user.rank}
                            </ThemedText>
                            <Image source={{ uri: user.avatar }} style={styles.avatar} />
                            <ThemedText style={[styles.userName, user.isCurrentUser && { fontWeight: 'bold' }]}>
                                {user.name}
                            </ThemedText>
                            <ThemedText style={[styles.userProgress, { color: secondaryColor }]}>
                                Day {user.progress}
                            </ThemedText>
                        </View>
                    ))}
                </View>

                {/* Leave Button */}
                <TouchableOpacity
                    style={[styles.leaveButton, { borderColor: '#EF4444' }]}
                    onPress={handleLeaveChallenge}
                >
                    <ThemedText style={styles.leaveText}>Leave Challenge</ThemedText>
                </TouchableOpacity>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    headerCard: {
        padding: 24,
        borderRadius: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 4,
    },
    participants: {
        fontSize: 14,
        fontWeight: '600',
    },
    card: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    progressRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
        marginBottom: 12,
    },
    progressValue: {
        fontSize: 32,
        fontWeight: 'bold',
    },
    progressTotal: {
        fontSize: 16,
        fontWeight: '600',
    },
    progressBar: {
        height: 8,
        borderRadius: 4,
        marginBottom: 8,
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    dateRange: {
        fontSize: 12,
        fontWeight: '600',
    },
    description: {
        fontSize: 14,
        lineHeight: 22,
    },
    ruleRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginBottom: 10,
    },
    ruleText: {
        flex: 1,
        fontSize: 14,
        lineHeight: 20,
    },
    leaderboardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginBottom: 4,
    },
    rank: {
        width: 30,
        fontSize: 14,
        fontWeight: 'bold',
    },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 10,
    },
    userName: {
        flex: 1,
        fontSize: 14,
    },
    userProgress: {
        fontSize: 12,
        fontWeight: '600',
    },
    leaveButton: {
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        marginTop: 8,
    },
    leaveText: {
        color: '#EF4444',
        fontSize: 14,
        fontWeight: 'bold',
    },
});
