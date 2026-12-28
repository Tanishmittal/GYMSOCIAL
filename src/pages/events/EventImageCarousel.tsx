import { MediaImage } from '@/elements/media-image';
import React, { useState } from 'react';
import {
    LayoutChangeEvent,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';

type Props = {
    images: string[];
    height: number;
    thumbnail?: boolean;
    resizeMode?: 'contain' | 'cover';
    overlay?: React.ReactNode;
    onPress?: () => void;
};

export function EventImageCarousel({ images, height, thumbnail = false, resizeMode = 'contain', overlay, onPress }: Props) {
    const [containerWidth, setContainerWidth] = useState(0);
    const [activeIndex, setActiveIndex] = useState(0);

    if (!images.length) return null;

    const handleLayout = (event: LayoutChangeEvent) => {
        const nextWidth = event.nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== containerWidth) {
            setContainerWidth(nextWidth);
        }
    };

    const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (containerWidth <= 0) return;
        const offsetX = event.nativeEvent.contentOffset.x;
        const nextIndex = Math.round(offsetX / containerWidth);
        setActiveIndex(Math.max(0, Math.min(nextIndex, images.length - 1)));
    };

    if (images.length === 1) {
        return (
            <Pressable
                disabled={!onPress}
                onPress={onPress}
                style={[styles.frame, { width: '100%', height }]}
            >
                <MediaImage
                    source={{ uri: images[0] }}
                    style={{ width: '100%', height }}
                    thumbnail={thumbnail}
                    resizeMode={resizeMode}
                />
                {overlay}
            </Pressable>
        );
    }

    return (
        <View style={[styles.frame, { width: '100%', height }]} onLayout={handleLayout}>
            {containerWidth > 0 && (
                <ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={handleMomentumScrollEnd}
                    scrollEventThrottle={16}
                >
                    {images.map((uri, index) => (
                        <Pressable
                            key={`${uri}-${index}`}
                            disabled={!onPress}
                            onPress={onPress}
                            style={{ width: containerWidth, height }}
                        >
                            <MediaImage
                                source={{ uri }}
                                style={{ width: containerWidth, height }}
                                thumbnail={thumbnail}
                                resizeMode={resizeMode}
                            />
                        </Pressable>
                    ))}
                </ScrollView>
            )}
            {overlay}
            <View style={styles.counterBadge} pointerEvents="none">
                <Text style={styles.counterText}>
                    {activeIndex + 1} / {images.length}
                </Text>
            </View>
            <View style={styles.dotsContainer} pointerEvents="none">
                <View style={styles.dotsPill}>
                    {images.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.dot,
                                index === activeIndex ? styles.dotActive : styles.dotInactive,
                            ]}
                        />
                    ))}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    frame: {
        backgroundColor: '#111827',
        overflow: 'hidden',
    },
    counterBadge: {
        position: 'absolute',
        top: 12,
        right: 12,
        backgroundColor: 'rgba(17, 24, 39, 0.72)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },
    counterText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.4,
    },
    dotsContainer: {
        position: 'absolute',
        bottom: 12,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    dotsPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(17, 24, 39, 0.45)',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 999,
    },
    dot: {
        width: 5,
        height: 5,
        borderRadius: 999,
    },
    dotActive: {
        backgroundColor: '#FFFFFF',
        width: 14,
    },
    dotInactive: {
        backgroundColor: 'rgba(255,255,255,0.55)',
    },
});
