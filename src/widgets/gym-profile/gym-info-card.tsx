import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, View } from 'react-native';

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
    const primaryColor = useThemeColor({}, 'primary');

    return (
        <View style={[styles.container, { backgroundColor: cardBg }]}>
            <Image
                source={{ uri: logoUrl }}
                style={styles.logo}
                contentFit="contain"
                transition={200}
            />

            <View style={styles.content}>
                <View style={styles.headerRow}>
                    <View style={styles.nameContainer}>
                        <ThemedText style={styles.name} type="subtitle">{name}</ThemedText>
                        <View style={[styles.verifiedBadge, { backgroundColor: '#3897f0' }]}>
                            <IconSymbol name="checkmark.seal.fill" size={12} color="#FFFFFF" />
                        </View>
                    </View>
                    <View style={styles.ratingPill}>
                        <IconSymbol name="star.fill" size={20} color="#FFB800" />
                        <ThemedText style={styles.ratingText}>{rating}</ThemedText>
                    </View>
                </View>

                <View style={styles.locationRow}>
                    <View style={styles.locationContainer}>
                        <View style={[styles.iconWrapper, { backgroundColor: secondaryText + '10' }]}>
                            <IconSymbol name="mappin.and.ellipse" size={14} color={secondaryText} />
                        </View>
                        <ThemedText style={styles.locationText} numberOfLines={1}>{location}</ThemedText>
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginHorizontal: 20,
        marginTop: -60,
        padding: 20,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',

    },
    logo: {
        width: 72,
        height: 72,
        borderRadius: 18,
        backgroundColor: '#F2F4F7',
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    content: {
        flex: 1,
        marginLeft: 18,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    nameContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        letterSpacing: -0.5,
    },
    verifiedBadge: {
        width: 18,
        height: 18,
        borderRadius: 9,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ratingPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 4,
    },
    ratingText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#030202ff',
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    locationContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: 10,
    },
    iconWrapper: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 6,
    },
    locationText: {
        fontSize: 13,
        color: '#667085',
        fontWeight: '500',
        flex: 1,
    },
});
