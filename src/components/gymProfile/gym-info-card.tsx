import React from 'react';
import { StyleSheet, View, Image } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';

interface GymInfoCardProps {
    name: string;
    location: string;
    rating: number;
    logoUrl: string;
}

export function GymInfoCard({ name, location, rating, logoUrl }: GymInfoCardProps) {
    const cardBg = useThemeColor({}, 'card');
    const primaryText = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <View style={[styles.container, { backgroundColor: cardBg }]}>
            <Image source={{ uri: logoUrl }} style={styles.logo} />

            <View style={styles.content}>
                <View style={styles.headerRow}>
                    <ThemedText style={styles.name} type="subtitle">{name}</ThemedText>
                    <View style={styles.ratingBadge}>
                        <IconSymbol name="star.fill" size={14} color="#FFB800" />
                        <ThemedText style={styles.ratingText}>{rating}</ThemedText>
                    </View>
                </View>

                <View style={styles.locationRow}>
                    <IconSymbol name="mappin.and.ellipse" size={16} color={secondaryText} />
                    <ThemedText style={styles.locationText}>{location}</ThemedText>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginTop: -50,
        padding: 16,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    logo: {
        width: 80,
        height: 80,
        borderRadius: 15,
        backgroundColor: '#f0f0f0',
    },
    content: {
        flex: 1,
        marginLeft: 16,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    name: {
        fontSize: 22,
        fontWeight: 'bold',
        flex: 1,
    },
    ratingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9FAFB',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginLeft: 8,
    },
    ratingText: {
        fontSize: 14,
        fontWeight: 'bold',
        marginLeft: 4,
        color: '#11181C',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    locationText: {
        fontSize: 14,
        color: '#667085',
        marginLeft: 4,
    },
});
