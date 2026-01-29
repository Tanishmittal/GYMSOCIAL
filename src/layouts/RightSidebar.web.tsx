import { Avatar } from '@/elements/avatar';
import { Badge } from '@/elements/badge';
import { ThemedText } from '@/elements/themed-text';
import { LAYOUT } from '@/constants/layout';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

interface RightSidebarProps {
    children?: React.ReactNode;
}

export function RightSidebar({ children }: RightSidebarProps) {
    const { width } = useWindowDimensions();
    const backgroundColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    // Only show on Extra Large screens
    if (Platform.OS !== 'web' || width < 1200) return null;

    const suggestions = [
        { id: '1', name: 'Coach Sarah', role: 'Yoga Expert', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100' },
        { id: '2', name: 'John Iron', role: 'Powerlifter', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100' },
        { id: '3', name: 'Elite Gym', role: 'Premium Facility', avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=100' },
    ];

    return (
        <View style={[styles.container, { backgroundColor, borderLeftColor: borderColor }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {children ? children : (
                    <>
                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>SUGGESTED TRAINERS</ThemedText>
                            {suggestions.map((item) => (
                                <View key={item.id} style={styles.item}>
                                    <Avatar uri={item.avatar} size={40} />
                                    <View style={styles.itemInfo}>
                                        <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                                        <ThemedText style={styles.itemRole}>{item.role}</ThemedText>
                                    </View>
                                    <Badge label="Follow" variant="stat" style={styles.followBadge} />
                                </View>
                            ))}
                        </View>

                        <View style={styles.section}>
                            <ThemedText style={styles.sectionTitle}>COMMUNITY ACHIEVEMENTS</ThemedText>
                            <View style={styles.statCard}>
                                <ThemedText style={styles.statValue}>1,240</ThemedText>
                                <ThemedText style={styles.statLabel}>Active Lifters</ThemedText>
                            </View>
                            <View style={styles.statCard}>
                                <ThemedText style={styles.statValue}>42</ThemedText>
                                <ThemedText style={styles.statLabel}>New PRs Today</ThemedText>
                            </View>
                        </View>
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: LAYOUT.RIGHT_SIDEBAR_WIDTH,
        height: '100%',
        padding: 24,
        borderLeftWidth: 1,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        color: '#8E8E93',
        letterSpacing: 1,
        marginBottom: 16,
    },
    item: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    itemInfo: {
        flex: 1,
        marginLeft: 12,
    },
    itemName: {
        fontSize: 14,
        fontWeight: '600',
    },
    itemRole: {
        fontSize: 12,
        color: '#8E8E93',
    },
    followBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    statCard: {
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '800',
    },
    statLabel: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 4,
    },
});
