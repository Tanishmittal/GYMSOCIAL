import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface BadgeItem {
    id: string;
    label: string;
    icon: string;
    color: string;
}

const BADGES: BadgeItem[] = [
    { id: '1', label: '100 DAYS', icon: 'dumbbell.fill', color: '#8E8E93' },
    { id: '2', label: 'EARLY BIRD', icon: 'sun.max.fill', color: '#FF9500' },
    { id: '3', label: 'STREAK', icon: 'bolt.fill', color: '#5AC8FA' },
    { id: '4', label: 'ELITE', icon: 'star.square.fill', color: '#AF52DE' },
    { id: '5', label: 'WARRIOR', icon: 'shield.fill', color: '#FF3B30' },
];

export function AchievementBadges() {
    const badgeBg = useThemeColor({}, 'badgeBg');
    const secondaryColor = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    return (
        <View style={styles.container}>
            <ThemedText style={[styles.sectionTitle, { color: textColor }]}>ACHIEVEMENT BADGES</ThemedText>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {BADGES.map((badge) => (
                    <View key={badge.id} style={styles.badgeItem}>
                        <View style={[styles.iconContainer, { backgroundColor: badgeBg }]}>
                            <IconSymbol name={badge.icon as any} size={24} color={badge.color} />
                        </View>
                        <ThemedText style={[styles.badgeLabel, { color: secondaryColor }]}>{badge.label}</ThemedText>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 10,
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        marginLeft: 20,
        marginBottom: 16,
        letterSpacing: 0.5,
    },
    scrollContent: {
        paddingHorizontal: 15,
    },
    badgeItem: {
        alignItems: 'center',
        marginHorizontal: 5,
        width: 80,
    },
    iconContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    badgeLabel: {
        fontSize: 10,
        fontWeight: '700',
        textAlign: 'center',
    },
});
