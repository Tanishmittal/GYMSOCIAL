import { ImageViewerModal } from '@/components/ImageViewerModal';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';

interface PhotoGalleryProps {
    images: string[];
    isOwner?: boolean;
    parentPadding?: number;
    onAddPhoto?: () => void;
    onImagePress?: (index: number) => void;
}

export function PhotoGallery({ images, isOwner, parentPadding = 16, onAddPhoto, onImagePress }: PhotoGalleryProps) {
    const { width } = useWindowDimensions();
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const primaryColor = useThemeColor({}, 'primary');
    const border = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');

    // Standard grid: 3 columns for mobile, 4-5 for tablets/web
    const totalPadding = parentPadding * 2; // Parent padding
    const gap = 8;
    const numColumns = width > 1000 ? 5 : width > 600 ? 4 : 3;
    const itemWidth = (width - totalPadding - (gap * (numColumns - 1))) / numColumns;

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
            {isOwner && onAddPhoto && (
                <View style={styles.headerRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="photo.on.rectangle.angled" size={16} color={primaryColor} />
                        <ThemedText style={styles.categoryTitle}>
                            Facility Gallery ({images.length})
                        </ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={onAddPhoto}
                        style={[styles.actionPill, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                    >
                        <IconSymbol name="plus" size={12} color={primaryColor} />
                        <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                            Manage Photos
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.grid}>
                {images.map((img, index) => (
                    <TouchableOpacity
                        key={index}
                        activeOpacity={0.8}
                        style={[styles.item, { width: itemWidth, height: itemWidth, backgroundColor: cardBg, borderColor: border }]}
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
        gap: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    titleWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    categoryTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    actionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
    },
    actionPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    item: {
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
    },
    image: {
        width: '100%',
        height: '100%',
    },
});
