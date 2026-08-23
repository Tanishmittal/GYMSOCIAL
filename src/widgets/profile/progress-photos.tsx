import { ImageViewerModal } from '@/components/ImageViewerModal';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import { StorageService } from '@/services/storage.service';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface ProgressPhoto {
    id: string;
    image: string;
    label: string;
    date: string;
}

interface ProgressPhotosProps {
    userId?: string;
    onAddPress?: () => void;
}

export function ProgressPhotos({ userId, onAddPress }: ProgressPhotosProps) {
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

    const loadPhotos = async () => {
        if (!userId) {
            setPhotos([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        const { data, error } = await ProfileService.getProgressPhotos(userId);
        if (data && data.length > 0) {
            setPhotos(data as ProgressPhoto[]);
        } else {
            setPhotos([]);
        }
        setLoading(false);
    };

    useEffect(() => {
        loadPhotos();
    }, [userId]);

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
            Alert.alert("Permission", "Camera permission is required");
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
            // 1. Upload to storage
            const { data: publicUrl, error: uploadError } = await StorageService.uploadImage(
                'progress_photos',
                userId,
                newPhotoUri
            );
            if (uploadError) throw uploadError;
            if (!publicUrl) throw new Error("Upload failed");

            // 2. Save to DB
            const { error: dbError } = await ProfileService.addProgressPhoto(
                userId,
                publicUrl,
                newPhotoLabel || 'Progress Photo'
            );
            if (dbError) throw dbError;

            // 3. Reset and Refresh
            setIsAddModalVisible(false);
            setNewPhotoUri(null);
            setNewPhotoLabel('');
            loadPhotos();
            Alert.alert("Success", "Progress photo added!");
        } catch (err: any) {
            console.error('Add progress photo error:', err);
            Alert.alert("Error", err.message || "Failed to add photo");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: cardBg, borderColor: border }]}>
            <View style={styles.header}>
                <ThemedText style={[styles.title, { color: textColor }]}>PROGRESS PHOTOS</ThemedText>
                <Pressable onPress={handleAddPhoto}>
                    <ThemedText style={[styles.addButton, { color: accentColor }]}>+ Add</ThemedText>
                </Pressable>
            </View>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator color={accentColor} />
                </View>
            ) : photos.length === 0 ? (
                <Pressable
                    style={[styles.emptyCard, { borderColor: border }]}
                    onPress={handleAddPhoto}
                >
                    <View style={[styles.emptyIconCircle, { backgroundColor: border }]}>
                        <IconSymbol name="camera.fill" size={22} color={secondaryColor} />
                    </View>
                    <ThemedText style={[styles.emptyTitle, { color: textColor }]}>Track Your Transformation</ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryColor }]}>Tap + or click here to upload your first progress photo</ThemedText>
                </Pressable>
            ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {photos.map((item, index) => (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.photoCard}
                            activeOpacity={0.85}
                            onPress={() => setViewerIndex(index)}
                        >
                            <Image source={{ uri: item.image }} style={styles.photo} />
                            <View style={styles.photoOverlay}>
                                <ThemedText style={styles.photoLabel}>{item.label}</ThemedText>
                                <ThemedText style={styles.photoDate}>{item.date}</ThemedText>
                            </View>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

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
                            <TouchableOpacity onPress={() => setIsAddModalVisible(false)}>
                                <IconSymbol name="xmark" size={20} color={secondaryColor} />
                            </TouchableOpacity>
                        </View>

                        {newPhotoUri ? (
                            <Image source={{ uri: newPhotoUri }} style={styles.modalPreview} />
                        ) : (
                            <View style={[styles.modalImagePlaceholder, { backgroundColor: border }]}>
                                <IconSymbol name="camera.fill" size={32} color={secondaryColor} />
                            </View>
                        )}

                        <View style={styles.modalActions}>
                            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: border }]} onPress={takePhoto}>
                                <IconSymbol name="camera.fill" size={18} color={textColor} />
                                <ThemedText style={styles.modalBtnText}>Camera</ThemedText>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalBtn, { backgroundColor: border }]} onPress={pickImage}>
                                <IconSymbol name="photo.on.rectangle" size={18} color={textColor} />
                                <ThemedText style={styles.modalBtnText}>Gallery</ThemedText>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={[styles.modalInput, { color: textColor, borderColor: border }]}
                            placeholder="Label (e.g. Day 30, Leg Day)"
                            placeholderTextColor={secondaryColor}
                            value={newPhotoLabel}
                            onChangeText={setNewPhotoLabel}
                        />

                        <TouchableOpacity
                            style={[
                                styles.submitBtn,
                                { backgroundColor: primaryColor, opacity: !newPhotoUri || isUploading ? 0.7 : 1 }
                            ]}
                            onPress={handleSubmitPhoto}
                            disabled={!newPhotoUri || isUploading}
                        >
                            {isUploading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <ThemedText style={styles.submitBtnText}>Save Progress</ThemedText>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    addButton: {
        fontSize: 13,
        fontWeight: '700',
    },
    scrollContent: {
        gap: 12,
    },
    loadingContainer: {
        padding: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoCard: {
        width: 120,
        height: 160,
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    photoOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 10,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    photoLabel: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '700',
    },
    photoDate: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 10,
        fontWeight: '600',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        padding: 24,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        gap: 20,
        paddingBottom: 40,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalImagePlaceholder: {
        height: 250,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: 'rgba(0,0,0,0.1)',
    },
    modalPreview: {
        height: 250,
        borderRadius: 20,
        resizeMode: 'cover',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
    },
    modalBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
    },
    modalBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
    modalInput: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 16,
        fontSize: 15,
    },
    submitBtn: {
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    submitBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    emptyCard: {
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderRadius: 14,
        paddingVertical: 24,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    emptyIconCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 4,
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: '700',
    },
    emptySubtitle: {
        fontSize: 12,
        textAlign: 'center',
        opacity: 0.8,
    },
});
