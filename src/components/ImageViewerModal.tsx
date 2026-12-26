import { MediaImage } from '@/elements/media-image';
import { IconSymbol } from '@/elements/icon-symbol';
import React from 'react';
import {
    Dimensions,
    Modal,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ImageViewerModalProps {
    visible: boolean;
    images: string[];
    initialIndex: number;
    onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function ImageViewerModal({ visible, images, initialIndex, onClose }: ImageViewerModalProps) {
    const [currentIndex, setCurrentIndex] = React.useState(initialIndex);
    const insets = useSafeAreaInsets();

    const [previousSelection, setPreviousSelection] = React.useState({ initialIndex, visible });
    if (previousSelection.initialIndex !== initialIndex || previousSelection.visible !== visible) {
        setPreviousSelection({ initialIndex, visible });
        setCurrentIndex(initialIndex);
    }

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    const handleNext = () => {
        if (currentIndex < images.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    if (!visible || images.length === 0) return null;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={[styles.container, { backgroundColor: 'rgba(0,0,0,0.95)' }]}>
                {/* Close Button */}
                <TouchableOpacity
                    style={[styles.closeButton, { top: insets.top + 10 }]}
                    onPress={onClose}
                >
                    <IconSymbol name="xmark.circle.fill" size={36} color="#fff" />
                </TouchableOpacity>

                {/* Image */}
                <MediaImage
                    source={{ uri: images[currentIndex] }}
                    style={styles.image}
                    resizeMode="contain"
                />

                {/* Navigation Arrows */}
                {currentIndex > 0 && (
                    <TouchableOpacity style={[styles.navButton, styles.navLeft]} onPress={handlePrev}>
                        <IconSymbol name="chevron.left" size={32} color="#fff" />
                    </TouchableOpacity>
                )}
                {currentIndex < images.length - 1 && (
                    <TouchableOpacity style={[styles.navButton, styles.navRight]} onPress={handleNext}>
                        <IconSymbol name="chevron.right" size={32} color="#fff" />
                    </TouchableOpacity>
                )}

                {/* Pagination Dots */}
                {images.length > 1 && (
                    <View style={[styles.pagination, { bottom: insets.bottom + 20 }]}>
                        {images.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.dot,
                                    { opacity: index === currentIndex ? 1 : 0.4 }
                                ]}
                            />
                        ))}
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButton: {
        position: 'absolute',
        right: 16,
        zIndex: 10,
    },
    image: {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT * 0.7,
    },
    navButton: {
        position: 'absolute',
        top: '50%',
        marginTop: -24,
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    navLeft: {
        left: 16,
    },
    navRight: {
        right: 16,
    },
    pagination: {
        position: 'absolute',
        flexDirection: 'row',
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#fff',
    },
});
