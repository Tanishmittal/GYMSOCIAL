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

// Fallback mock data when no photos exist
const FALLBACK_PHOTOS: ProgressPhoto[] = [
    { id: '1', date: 'Jan 2024', label: 'Start', image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400' },
    { id: '2', date: 'Apr 2024', label: '3 Months', image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400' },
    { id: '3', date: 'Jul 2024', label: '6 Months', image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400' },
    { id: '4', date: 'Oct 2024', label: '9 Months', image: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=400' },
];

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

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');

    const loadPhotos = async () => {
        if (!userId) {
            setPhotos(FALLBACK_PHOTOS);
            setLoading(false);
            return;
        }
        setLoading(true);
        const { data, error } = await ProfileService.getProgressPhotos(userId);
        if (data && data.length > 0) {
            setPhotos(data as ProgressPhoto[]);
        } else {
            setPhotos(FALLBACK_PHOTOS);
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
            ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    {photos.map((item) => (
                        <View key={item.id} style={styles.photoCard}>
                            <Image source={{ uri: item.image }} style={styles.photo} />
                            <View style={styles.photoOverlay}>
                                <ThemedText style={styles.photoLabel}>{item.label}</ThemedText>
                                <ThemedText style={styles.photoDate}>{item.date}</ThemedText>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}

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
        marginHorizontal: 20,
        marginVertical: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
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
});
