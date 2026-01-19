import React from 'react';
import { StyleSheet, View, Image, TouchableOpacity, useWindowDimensions } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';

interface PhotoGalleryProps {
    images: string[];
}

export function PhotoGallery({ images }: PhotoGalleryProps) {
    const { width } = useWindowDimensions();

    // Calculate width for 2 columns (mobile) or 3 columns (larger screens)
    const padding = 20 * 2;
    const gap = 12;
    const numColumns = width > 768 ? 3 : 2;
    const itemWidth = (width - padding - (gap * (numColumns - 1))) / numColumns;

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Gallery</ThemedText>
            <View style={styles.grid}>
                {images.map((img, index) => (
                    <TouchableOpacity
                        key={index}
                        activeOpacity={0.8}
                        style={[styles.item, { width: itemWidth, height: itemWidth }]}
                    >
                        <Image source={{ uri: img }} style={styles.image} />
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        marginHorizontal: 20,
        marginBottom: 16,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 20,
        gap: 12,
    },
    item: {
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#f0f0f0',
    },
    image: {
        width: '100%',
        height: '100%',
    },
});
