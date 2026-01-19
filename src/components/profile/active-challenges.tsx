import React from 'react';
import { StyleSheet, View, ScrollView, Pressable } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

const CHALLENGES = [
    {
        id: '1',
        title: '30-Day Squat Challenge',
        progress: 18,
        total: 30,
        icon: 'dumbbell.fill',
        color: '#FF6B6B',
    },
    {
        id: '2',
        title: '10K Steps Daily',
        progress: 7,
        total: 14,
        icon: 'bolt.fill',
        color: '#4ECDC4',
    },
    {
        id: '3',
        title: 'No Sugar Week',
        progress: 5,
        total: 7,
        icon: 'heart.fill',
        color: '#FF9F43',
    },
];

export function ActiveChallenges() {
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>ACTIVE CHALLENGES</ThemedText>
                <Pressable>
                    <ThemedText style={[styles.joinButton, { color: accentColor }]}>Join New</ThemedText>
                </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {CHALLENGES.map((challenge) => {
                    const progressPercent = (challenge.progress / challenge.total) * 100;
                    return (
                        <View key={challenge.id} style={[styles.challengeCard, { borderColor: border }]}>
                            <View style={[styles.iconCircle, { backgroundColor: challenge.color + '20' }]}>
                                <IconSymbol name={challenge.icon as any} size={20} color={challenge.color} />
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
                        </View>
                    );
                })}
            </ScrollView>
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
