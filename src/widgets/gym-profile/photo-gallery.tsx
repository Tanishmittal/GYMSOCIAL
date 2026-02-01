import { ImageViewerModal } from '@/components/ImageViewerModal';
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

    // Standard grid: 3 columns for mobile, 4-5 for tablets/web
    const padding = 20 * 2; // Parent padding
    const gap = 8;
    const numColumns = width > 1000 ? 5 : width > 600 ? 4 : 3;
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
            <View style={styles.grid}>
                {images.map((img, index) => (
                    <TouchableOpacity
                        key={index}
                        activeOpacity={0.8}
                        style={[styles.item, { width: itemWidth, height: itemWidth }]}
                        onPress={() => handleImagePress(index)}
                    >
                        <Image source={{ uri: img }} style={styles.image} resizeMode="cover" />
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
        width: '100%',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    item: {
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: '#f0f0f0',
    },
    image: {
        width: '100%',
        height: '100%',
    },
});
