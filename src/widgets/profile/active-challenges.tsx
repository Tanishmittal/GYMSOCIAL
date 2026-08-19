import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { FitnessService } from '@/services/fitness.service';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

interface Challenge {
    id: string;
    title: string;
    progress: number;
    total: number;
    icon: IconSymbolName;
    color: string;
}

// Fallback mock data when no challenges exist or user is not logged in
const FALLBACK_CHALLENGES: Challenge[] = [
    { id: '1', title: '30-Day Squat Challenge', progress: 18, total: 30, icon: 'dumbbell.fill', color: '#FF6B6B' },
    { id: '2', title: '10K Steps Daily', progress: 7, total: 14, icon: 'bolt.fill', color: '#4ECDC4' },
    { id: '3', title: 'No Sugar Week', progress: 5, total: 7, icon: 'heart.fill', color: '#FF9F43' },
];

interface ActiveChallengesProps {
    userId?: string;
    onJoinPress?: () => void;
}

export function ActiveChallenges({ userId, onJoinPress }: ActiveChallengesProps) {
    const router = useRouter();
    const [challenges, setChallenges] = useState<Challenge[]>([]);
    const [loading, setLoading] = useState(true);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    useEffect(() => {
        const loadChallenges = async () => {
            if (!userId) {
                setChallenges(FALLBACK_CHALLENGES);
                setLoading(false);
                return;
            }
            setLoading(true);
            const { data } = await FitnessService.getUserChallenges(userId);
            if (data && data.length > 0) {
                setChallenges(data as Challenge[]);
            } else {
                setChallenges(FALLBACK_CHALLENGES);
            }
            setLoading(false);
        };
        loadChallenges();
    }, [userId]);

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>ACTIVE CHALLENGES</ThemedText>
                <Pressable onPress={onJoinPress || (() => router.push({ pathname: '/challenge/[id]', params: { id: '1' } }))}>
                    <ThemedText style={[styles.joinButton, { color: accentColor }]}>Join New</ThemedText>
                </Pressable>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={accentColor} />
                </View>
            ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {challenges.map((challenge) => {
                        const progressPercent = (challenge.progress / challenge.total) * 100;
                        return (
                            <Pressable
                                key={challenge.id}
                                style={[styles.challengeCard, { borderColor: border }]}
                                onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: challenge.id } })}
                            >
                                <View style={[styles.iconCircle, { backgroundColor: challenge.color + '20' }]}>
                                    <IconSymbol name={challenge.icon} size={20} color={challenge.color} />
                                </View>
                                <ThemedText style={[styles.challengeTitle, { color: textColor }]} numberOfLines={2}>
                                    {challenge.title}
                                </ThemedText>
                                <View style={styles.progressContainer}>
                                    <View style={[styles.progressBg, { backgroundColor: border }]}>
                                        <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: challenge.color }]} />
                                    </View>
                                    <ThemedText style={[styles.progressText, { color: secondaryColor }]}>
                                        {challenge.progress}/{challenge.total} days
                                    </ThemedText>
                                </View>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    joinButton: {
        fontSize: 13,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 12,
    },
    loadingContainer: {
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    challengeCard: {
        width: 140,
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
    },
    iconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    challengeTitle: {
        fontSize: 13,
        fontWeight: '700',
        marginBottom: 12,
        lineHeight: 18,
    },
    progressContainer: {},
    progressBg: {
        height: 6,
        borderRadius: 3,
        overflow: 'hidden',
        marginBottom: 6,
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
    },
    progressText: {
        fontSize: 10,
        fontWeight: '600',
    },
});
