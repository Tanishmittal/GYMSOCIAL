import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useAddStoryPage } from './useAddStoryPage';

export function AddStoryPage() {
    const {
        imageUri,
        pickImage,
        takePhoto,
        handleSubmit,
        isLoading
    } = useAddStoryPage();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScreenHeader
                title="Add to Story"
                leftAction="close"
            />

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                {imageUri ? (
                    <View style={[styles.previewContainer, { borderColor: border }]}>
                        <Image source={{ uri: imageUri }} style={styles.previewImage} />
                        <Pressable
                            style={styles.removeButton}
                            onPress={() => handleSubmit()} // Just a placeholder for now, maybe use setImageUri(null)
                        >
                            {/* We need a way to clear selection, adding it to the hook next if needed */}
                        </Pressable>
                    </View>
                ) : (
                    <View style={[styles.uploadSection, { backgroundColor: cardBg, borderColor: border }]}>
                        <IconSymbol name="camera.shutter.button.fill" size={48} color={secondaryColor} />
                        <ThemedText style={styles.uploadText}>Capture your fitness journey</ThemedText>
                    </View>
                )}

                <View style={styles.buttonRow}>
                    <Pressable
                        style={[styles.actionButton, { backgroundColor: cardBg, borderColor: border }]}
                        onPress={takePhoto}
                    >
                        <IconSymbol name="camera.fill" size={24} color={primaryColor} />
                        <ThemedText style={styles.actionText}>Camera</ThemedText>
                    </Pressable>

                    <Pressable
                        style={[styles.actionButton, { backgroundColor: cardBg, borderColor: border }]}
                        onPress={pickImage}
                    >
                        <IconSymbol name="photo.on.rectangle.angled" size={24} color={primaryColor} />
                        <ThemedText style={styles.actionText}>Gallery</ThemedText>
                    </Pressable>
                </View>

                <Pressable
                    style={[styles.submitButton, { backgroundColor: primaryColor, opacity: isLoading || !imageUri ? 0.7 : 1 }]}
                    onPress={handleSubmit}
                    disabled={isLoading || !imageUri}
                >
                    <ThemedText style={styles.submitText}>
                        {isLoading ? 'Sharing...' : 'Share Story'}
                    </ThemedText>
                </Pressable>

                <ThemedText style={styles.hint}>
                    Stories vanish after 24 hours. Keep it real, keep it fit!
                </ThemedText>
            </ScrollView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 20,
        gap: 20,
    },
    uploadSection: {
        height: 350,
        borderRadius: 24,
        borderWidth: 2,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    uploadText: {
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        paddingHorizontal: 40,
    },
    previewContainer: {
        height: 350,
        borderRadius: 24,
        borderWidth: 1,
        overflow: 'hidden',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 12,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 14,
        borderWidth: 1,
        gap: 8,
    },
    actionText: {
        fontSize: 14,
        fontWeight: '600',
    },
    submitButton: {
        paddingVertical: 16,
        borderRadius: 14,
        alignItems: 'center',
        marginTop: 10,
    },
    submitText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    hint: {
        textAlign: 'center',
        color: '#667085',
        fontSize: 12,
        marginTop: 8,
    },
    removeButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 20,
        padding: 8,
    }
});
