import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';

interface Amenity {
    id: string;
    name: string;
    icon: string;
}

interface AmenitiesGridProps {
    amenities: Amenity[];
}

export function AmenitiesGrid({ amenities }: AmenitiesGridProps) {
    const cardBg = useThemeColor({}, 'card');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Amenities</ThemedText>
            <View style={styles.grid}>
                {amenities.map((item) => (
                    <View key={item.id} style={styles.item}>
                        <View style={[styles.iconContainer, { backgroundColor: cardBg }]}>
                            <IconSymbol name={item.icon as any} size={24} color={secondaryText} />
                        </View>
                        <ThemedText style={styles.label}>{item.name}</ThemedText>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    item: {
        width: '20%',
        alignItems: 'center',
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    label: {
        fontSize: 10,
        fontWeight: '600',
        color: '#667085',
        textAlign: 'center',
    },
});
