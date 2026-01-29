import { ImageViewerModal } from '@/components/ImageViewerModal';
import { ThemedText } from '@/elements/themed-text';
import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface PhotoGalleryProps {
    images: string[];
    onImagePress?: (index: number) => void;
}

export function PhotoGallery({ images, onImagePress }: PhotoGalleryProps) {
    const { width } = useWindowDimensions();
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    // Calculate width for 2 columns (mobile) or 3 columns (larger screens)
    const padding = 20 * 2;
    const gap = 12;
    const numColumns = width > 768 ? 3 : 2;
    const itemWidth = (width - padding - (gap * (numColumns - 1))) / numColumns;

    const handleImagePress = (index: number) => {
        if (onImagePress) {
            onImagePress(index);
        } else {
            setSelectedIndex(index);
            setViewerVisible(true);
        }
    };

    return (
        <View style={styles.container}>
            <ThemedText style={styles.title}>Gallery</ThemedText>
            <View style={styles.grid}>
                {images.map((img, index) => (
                    <TouchableOpacity
                        key={index}
                        activeOpacity={0.8}
                        style={[styles.item, { width: itemWidth, height: itemWidth }]}
                        onPress={() => handleImagePress(index)}
                    >
                        <Image source={{ uri: img }} style={styles.image} />
                    </TouchableOpacity>
                ))}
            </View>

            <ImageViewerModal
                visible={viewerVisible}
                images={images}
                initialIndex={selectedIndex}
                onClose={() => setViewerVisible(false)}
            />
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
