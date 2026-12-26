import { MediaImage } from '@/elements/media-image';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface ProgressPhoto {
    id: string;
    image: string;
    label: string;
    date: string;
}

interface ProgressPhotosProps {
    userId?: string;
    isOwner?: boolean;
    onAddPress?: () => void;
}

export function ProgressPhotos({ userId, isOwner = true, onAddPress }: ProgressPhotosProps) {
    const isDark = useColorScheme() === 'dark';
    const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [newPhotoUri, setNewPhotoUri] = useState<string | null>(null);
    const [newPhotoLabel, setNewPhotoLabel] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');
    const badgeBg = useThemeColor({}, 'badgeBg');

    const loadPhotos = useCallback(async () => {
        if (!userId) {
            setPhotos([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        const { data } = await ProfileService.getProgressPhotos(userId);
        if (data && data.length > 0) {
            setPhotos(data as ProgressPhoto[]);
        } else {
            setPhotos([]);
        }
        setLoading(false);
    }, [userId]);

    useEffect(() => {
        const pendingLoad = setTimeout(() => {
            void loadPhotos();
        }, 0);
        return () => clearTimeout(pendingLoad);
    }, [loadPhotos]);

    const handleAddPhoto = () => {
        if (onAddPress) {
            onAddPress();
        } else {
            setIsAddModalVisible(true);
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [3, 4],
            quality: 0.8,
        });

        if (!result.canceled) {
            setNewPhotoUri(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission', 'Camera permission is required');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [3, 4],
            quality: 0.8,
        });

        if (!result.canceled) {
            setNewPhotoUri(result.assets[0].uri);
        }
    };

    const handleSubmitPhoto = async () => {
        if (!newPhotoUri || !userId) return;

        setIsUploading(true);
        try {
            const { data: publicUrl, error: uploadError } = await StorageService.uploadImage(
                'progress_photos',
                userId,
                newPhotoUri
            );
            if (uploadError) throw uploadError;
            if (!publicUrl) throw new Error('Upload failed');

            const { error: dbError } = await ProfileService.addProgressPhoto(
                userId,
                publicUrl,
                newPhotoLabel || 'Progress Photo'
            );
            if (dbError) throw dbError;

            setIsAddModalVisible(false);
            setNewPhotoUri(null);
            setNewPhotoLabel('');
            loadPhotos();
            Alert.alert('Success', 'Progress photo added!');
        } catch (err: any) {
            console.error('Add progress photo error:', err);
            Alert.alert('Error', err.message || 'Failed to add photo');
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <View style={styles.cardOuterWrapper}>
            <View style={[styles.islandCard, { backgroundColor: cardBg, borderColor: border }]}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <View style={[styles.headerDot, { backgroundColor: accentColor }]} />
                        <ThemedText style={[styles.title, { color: textColor }]}>
                            TRANSFORMATION TIMELINE
                        </ThemedText>
                    </View>
                    {isOwner && (
                        <TouchableOpacity
                            style={[styles.headerPillBtn, { backgroundColor: badgeBg }]}
                            onPress={handleAddPhoto}
                            activeOpacity={0.8}
                        >
                            <IconSymbol name="plus" size={13} color={primaryColor} />
                            <ThemedText style={[styles.headerPillText, { color: textColor }]}>
                                Log
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                </View>

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator color={accentColor} />
                    </View>
                ) : photos.length === 0 ? (
                    <Pressable
                        style={[
                            styles.emptyCard,
                            { borderColor: border, backgroundColor: isDark ? '#161618' : '#FAFAFA' },
                        ]}
                        onPress={isOwner ? handleAddPhoto : undefined}
                        disabled={!isOwner}
                    >
                        <View style={[styles.emptyIconCircle, { backgroundColor: badgeBg }]}>
                            <IconSymbol name="camera.fill" size={22} color={accentColor} />
                        </View>
                        <ThemedText style={[styles.emptyTitle, { color: textColor }]}>
                            {isOwner ? 'Track Your Transformation' : 'No Transformation Photos'}
                        </ThemedText>
                        <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>
                            {isOwner
                                ? 'Snap or upload photos to visualize your physique changes over time'
                                : 'This user has not shared any transformation photos yet.'}
                        </ThemedText>
                        {isOwner && (
                            <View style={[styles.emptyAddPill, { backgroundColor: primaryColor }]}>
                                <IconSymbol name="plus" size={13} color={isDark ? '#000000' : '#FFFFFF'} />
                                <ThemedText style={[styles.emptyAddPillText, { color: isDark ? '#000000' : '#FFFFFF' }]}>
                                    Add First Photo
                                </ThemedText>
                            </View>
                        )}
                    </Pressable>
                ) : (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        {/* Story-style Add Card */}
                        {isOwner && (
                            <TouchableOpacity
                                style={[
                                    styles.addPhotoCard,
                                    {
                                        borderColor: border,
                                        backgroundColor: isDark ? '#161618' : '#F7F7F8',
                                    },
                                ]}
                                activeOpacity={0.8}
                                onPress={handleAddPhoto}
                            >
                                <View style={[styles.addCircleBadge, { backgroundColor: primaryColor }]}>
                                    <IconSymbol name="plus" size={16} color={isDark ? '#000000' : '#FFFFFF'} />
                                </View>
                                <ThemedText style={[styles.addCardLabel, { color: textColor }]}>
                                    Log Today
                                </ThemedText>
                            </TouchableOpacity>
                        )}

                        {/* Photo Cards */}
                        {photos.map((item, index) => (
                            <TouchableOpacity
                                key={item.id}
                                style={[styles.photoCard, { borderColor: border }]}
                                activeOpacity={0.88}
                                onPress={() => setViewerIndex(index)}
                            >
                                <MediaImage source={{ uri: item.image }} style={styles.photo} resizeMode="cover" />

                                {item.date ? (
                                    <View style={styles.dateBadge}>
                                        <ThemedText style={styles.dateBadgeText}>{item.date}</ThemedText>
                                    </View>
                                ) : null}

                                <LinearGradient
                                    colors={['rgba(0,0,0,0.1)', 'transparent', 'rgba(0,0,0,0.88)']}
                                    locations={[0, 0.4, 1]}
                                    style={styles.photoOverlay}
                                >
                                    <ThemedText style={styles.photoLabel} numberOfLines={1} ellipsizeMode="tail">
                                        {item.label}
                                    </ThemedText>
                                </LinearGradient>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                )}
            </View>

            {/* Fullscreen Image Viewer Modal */}
            <ImageViewerModal
                visible={viewerIndex !== null}
                images={photos.map((p) => p.image)}
                initialIndex={viewerIndex ?? 0}
                onClose={() => setViewerIndex(null)}
            />

            {/* Add Photo Modal */}
            <Modal
                visible={isAddModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setIsAddModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
                        <View style={styles.modalHeader}>
                            <ThemedText style={styles.modalTitle}>Add Progress Photo</ThemedText>
                            <TouchableOpacity
                                onPress={() => setIsAddModalVisible(false)}
                                hitSlop={8}
                                style={styles.closeBtn}
                            >
                                <IconSymbol name="xmark" size={20} color={secondaryColor} />
                            </TouchableOpacity>
                        </View>

                        {newPhotoUri ? (
                            <Image source={{ uri: newPhotoUri }} style={styles.modalPreview} />
                        ) : (
                            <View
                                style={[
                                    styles.modalImagePlaceholder,
                                    { borderColor: border, backgroundColor: isDark ? '#18181B' : '#F9F9FB' },
                                ]}
                            >
                                <IconSymbol name="camera.fill" size={36} color={secondaryColor} />
                                <ThemedText style={[styles.placeholderText, { color: secondaryColor }]}>
                                    Select or capture a photo
                                </ThemedText>
                            </View>
                        )}

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: badgeBg }]}
                                onPress={takePhoto}
                                activeOpacity={0.8}
                            >
                                <IconSymbol name="camera.fill" size={18} color={textColor} />
                                <ThemedText style={[styles.modalBtnText, { color: textColor }]}>Camera</ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modalBtn, { backgroundColor: badgeBg }]}
                                onPress={pickImage}
                                activeOpacity={0.8}
                            >
                                <IconSymbol name="photo.on.rectangle" size={18} color={textColor} />
                                <ThemedText style={[styles.modalBtnText, { color: textColor }]}>Gallery</ThemedText>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={[
                                styles.modalInput,
                                {
                                    color: textColor,
                                    borderColor: border,
                                    backgroundColor: isDark ? '#18181B' : '#F9F9FB',
                                },
                            ]}
                            placeholder="Label (e.g. Day 30, Bulking Phase, Leg Day)"
                            placeholderTextColor={secondaryColor}
                            value={newPhotoLabel}
                            onChangeText={setNewPhotoLabel}
                        />

                        <TouchableOpacity
                            style={[
                                styles.submitBtn,
                                { backgroundColor: primaryColor, opacity: !newPhotoUri || isUploading ? 0.6 : 1 },
                            ]}
                            onPress={handleSubmitPhoto}
                            disabled={!newPhotoUri || isUploading}
                            activeOpacity={0.8}
                        >
                            {isUploading ? (
                                <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
                            ) : (
                                <ThemedText
                                    style={[
                                        styles.submitBtnText,
                                        { color: isDark ? '#000000' : '#FFFFFF' },
                                    ]}
                                >
                                    Save Progress
                                </ThemedText>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    cardOuterWrapper: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 12,
        marginBottom: 14,
    },
    islandCard: {
        borderRadius: 26,
        padding: 16,
        borderWidth: 1,
        elevation: 0,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    headerDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    title: {
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    headerPillBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 14,
        minHeight: 32,
    },
    headerPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 10,
        paddingRight: 8,
    },
    loadingContainer: {
        padding: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addPhotoCard: {
        width: 96,
        height: 132,
        borderRadius: 20,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    addCircleBadge: {
        width: 34,
        height: 34,
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addCardLabel: {
        fontSize: 11,
        fontWeight: '700',
    },
    photoCard: {
        width: 96,
        height: 132,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        borderWidth: 1,
        backgroundColor: '#000000',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    dateBadge: {
        position: 'absolute',
        top: 6,
        right: 6,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        paddingHorizontal: 6,
        paddingVertical: 2.5,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        zIndex: 2,
    },
    dateBadgeText: {
        color: '#FFFFFF',
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    photoOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 8,
        paddingBottom: 8,
        paddingTop: 24,
        justifyContent: 'flex-end',
    },
    photoLabel: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '700',
        lineHeight: 14,
        textShadowColor: 'rgba(0, 0, 0, 0.8)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    emptyCard: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 20,
        paddingVertical: 22,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    emptyIconCircle: {
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 2,
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: '700',
    },
    emptySubtitle: {
        fontSize: 12,
        textAlign: 'center',
        opacity: 0.8,
        lineHeight: 17,
        maxWidth: 260,
    },
    emptyAddPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 16,
        marginTop: 6,
        minHeight: 36,
    },
    emptyAddPillText: {
        fontSize: 12,
        fontWeight: '700',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.65)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        padding: 22,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        gap: 16,
        paddingBottom: 36,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    closeBtn: {
        padding: 6,
    },
    modalImagePlaceholder: {
        height: 220,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderStyle: 'dashed',
        gap: 8,
    },
    placeholderText: {
        fontSize: 13,
        fontWeight: '500',
    },
    modalPreview: {
        height: 220,
        borderRadius: 20,
        resizeMode: 'cover',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 10,
    },
    modalBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
        borderRadius: 16,
        gap: 8,
    },
    modalBtnText: {
        fontSize: 14,
        fontWeight: '700',
    },
    modalInput: {
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 14,
        minHeight: 46,
    },
    submitBtn: {
        minHeight: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitBtnText: {
        fontSize: 15,
        fontWeight: '700',
    },
});

