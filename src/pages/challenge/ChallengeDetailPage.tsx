import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { FitnessService } from '@/services/fitness.service';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface ChallengeDetail {
    id: string;
    title: string;
    description: string;
    icon: string;
    color: string;
    total: number;
    participants: number;
    start_date?: string | null;
    end_date?: string | null;
    rules: string[];
    progress: number;
    isJoined: boolean;
}

const formatDate = (value?: string | null) => {
    if (!value) return 'Ongoing';
    const date = new Date(value);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export function ChallengeDetailPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const { user } = useAuth();

    const [challenge, setChallenge] = useState<ChallengeDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [isJoining, setIsJoining] = useState(false);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    useEffect(() => {
        if (!id) return;

        const load = async () => {
            setLoading(true);
            const { data, error } = await FitnessService.getChallenge(id as string, user?.id);
            if (!error && data) {
                setChallenge(data);
            } else {
                setChallenge(null);
            }
            setLoading(false);
        };

        load();
    }, [id, user?.id]);

    const handleJoin = async () => {
        if (!challenge || !user) return;
        setIsJoining(true);
        const { error } = await FitnessService.joinChallenge(user.id, {
            id: challenge.id,
            title: challenge.title,
            icon: challenge.icon,
            color: challenge.color,
            total: challenge.total,
        });
        setIsJoining(false);
        if (error) {
            Alert.alert('Error', 'Failed to join challenge');
            return;
        }
        const { data } = await FitnessService.getChallenge(challenge.id, user.id);
        if (data) setChallenge(data);
    };

    const handleLeave = async () => {
        if (!challenge || !user) return;
        setIsJoining(true);
        const { error } = await FitnessService.leaveChallenge(user.id, challenge.id);
        setIsJoining(false);
        if (error) {
            Alert.alert('Error', 'Failed to leave challenge');
            return;
        }
        const { data } = await FitnessService.getChallenge(challenge.id, user.id);
        if (data) setChallenge(data);
    };

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={primaryColor} />
            </ThemedView>
        );
    }

    if (!challenge) {
        return (
            <ThemedView style={[styles.container, styles.center]}>
                <ThemedText>Challenge not found</ThemedText>
            </ThemedView>
        );
    }

    const progressPercent = Math.min(100, (challenge.progress / challenge.total) * 100);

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
                        <IconSymbol name={(challenge.icon || 'dumbbell.fill') as IconSymbolName} size={32} color={challenge.color} />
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
                            {challenge.isJoined ? `Day ${challenge.progress}` : 'Not started'}
                        </ThemedText>
                        <ThemedText style={[styles.progressTotal, { color: secondaryColor }]}>
                            of {challenge.total}
                        </ThemedText>
                    </View>
                    <View style={[styles.progressBar, { backgroundColor: borderColor }]}>
                        <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: challenge.color }]} />
                    </View>
                    <ThemedText style={[styles.dateRange, { color: secondaryColor }]}>
                        {formatDate(challenge.start_date)} - {formatDate(challenge.end_date)}
                    </ThemedText>
                </View>

                {/* Description */}
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <ThemedText style={styles.sectionTitle}>About</ThemedText>
                    <ThemedText style={[styles.description, { color: secondaryColor }]}>
                        {challenge.description || 'No description yet.'}
                    </ThemedText>
                </View>

                {/* Rules */}
                {challenge.rules.length > 0 && (
                    <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                        <ThemedText style={styles.sectionTitle}>Rules</ThemedText>
                        {challenge.rules.map((rule, index) => (
                            <View key={index} style={styles.ruleRow}>
                                <IconSymbol name="checkmark.circle.fill" size={18} color={challenge.color} />
                                <ThemedText style={styles.ruleText}>{rule}</ThemedText>
                            </View>
                        ))}
                    </View>
                )}

                {/* Join / Leave Button */}
                {challenge.isJoined ? (
                    <TouchableOpacity
                        style={[styles.leaveButton, { borderColor: '#EF4444' }]}
                        onPress={handleLeave}
                        disabled={isJoining}
                    >
                        <ThemedText style={styles.leaveText}>Leave Challenge</ThemedText>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[styles.joinButton, { backgroundColor: challenge.color }]}
                        onPress={handleJoin}
                        disabled={isJoining}
                    >
                        <IconSymbol name="plus.circle.fill" size={20} color="#fff" />
                        <ThemedText style={styles.joinText}>Join Challenge</ThemedText>
                    </TouchableOpacity>
                )}
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        justifyContent: 'center',
        alignItems: 'center',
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
    joinButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 14,
        borderRadius: 12,
        gap: 8,
        marginTop: 8,
    },
    joinText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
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