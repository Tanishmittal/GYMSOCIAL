import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddStoryPage } from './useAddStoryPage';

export function AddStoryPage() {
    const { imageUri, setImageUri, storyError, pickImage, takePhoto, handleSubmit, isLoading } = useAddStoryPage();
    const { bottom } = useSafeAreaInsets();
    const background = useThemeColor({}, 'background');
    const secondary = useThemeColor({}, 'secondary');
    const card = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const primary = useThemeColor({}, 'primary');
    const badge = useThemeColor({}, 'badgeBg');
    const shareDisabled = isLoading || !imageUri;

    return (
        <View style={[styles.screen, { backgroundColor: background }]}>
            <ScreenHeader title="Create Story" leftAction="close" />
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.composer}>
                    {imageUri ? (
                        <View style={styles.preview}>
                            <Image
                                accessibilityLabel="Selected story photo"
                                source={{ uri: imageUri }}
                                style={StyleSheet.absoluteFill}
                                resizeMode="contain"
                            />
                            <Pressable
                                style={styles.remove}
                                accessibilityRole="button"
                                accessibilityLabel="Remove photo"
                                disabled={isLoading}
                                onPress={() => setImageUri(null)}
                            >
                                <IconSymbol name="xmark" size={18} color="#fff" />
                            </Pressable>
                        </View>
                    ) : (
                        <View style={[styles.emptyPreview, { backgroundColor: card, borderColor: border }]}>
                            <View style={[styles.photoIcon, { backgroundColor: badge }]}>
                                <IconSymbol name="photo.fill" size={26} color={primary} />
                            </View>
                            <ThemedText accessibilityRole="header" style={styles.emptyTitle}>Add a photo</ThemedText>
                            <ThemedText style={[styles.note, { color: secondary }]}>Take a photo or choose one from your gallery.</ThemedText>
                        </View>
                    )}

                    <View style={styles.row}>
                        <Pressable
                            style={[styles.sourceButton, { backgroundColor: card, borderColor: border }]}
                            accessibilityRole="button"
                            accessibilityLabel={imageUri ? 'Replace photo using camera' : 'Take photo'}
                            disabled={isLoading}
                            onPress={takePhoto}
                        >
                            <IconSymbol name="camera.fill" size={19} color={primary} />
                            <ThemedText style={styles.buttonText}>Camera</ThemedText>
                        </Pressable>
                        <Pressable
                            style={[styles.sourceButton, { backgroundColor: card, borderColor: border }]}
                            accessibilityRole="button"
                            accessibilityLabel={imageUri ? 'Replace photo from gallery' : 'Choose photo from gallery'}
                            disabled={isLoading}
                            onPress={pickImage}
                        >
                            <IconSymbol name="photo.on.rectangle.angled" size={19} color={primary} />
                            <ThemedText style={styles.buttonText}>Gallery</ThemedText>
                        </Pressable>
                    </View>
                </View>
            </ScrollView>
            <View style={[styles.footer, { backgroundColor: card, borderTopColor: border, paddingBottom: Math.max(bottom, 12) }]}>
                <View style={styles.footerContent}>
                    {storyError ? <ThemedText accessibilityRole="alert" style={styles.note}>{storyError}</ThemedText> : null}
                    <ThemedText style={[styles.note, { color: secondary }]}>Visible for 24 hours</ThemedText>
                    <Pressable
                        style={[styles.share, { backgroundColor: shareDisabled ? badge : primary }]}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: shareDisabled, busy: isLoading }}
                        disabled={shareDisabled}
                        onPress={handleSubmit}
                    >
                        {isLoading && <ActivityIndicator color={secondary} size="small" />}
                        <ThemedText style={[styles.buttonText, { color: shareDisabled ? secondary : background }]}>
                            {isLoading ? 'Sharing…' : 'Share Story'}
                        </ThemedText>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 20 },
    composer: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 16 },
    preview: {
        width: '100%', maxWidth: 260, aspectRatio: 9 / 16, alignSelf: 'center',
        borderRadius: 20, overflow: 'hidden', backgroundColor: '#181818',
    },
    emptyPreview: {
        minHeight: 220, padding: 24, borderRadius: 20, borderWidth: 1,
        alignItems: 'center', justifyContent: 'center', gap: 10,
    },
    photoIcon: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { fontSize: 20, fontWeight: '700' },
    note: { fontSize: 13, lineHeight: 19, textAlign: 'center' },
    row: { flexDirection: 'row', gap: 12 },
    sourceButton: {
        flex: 1, minHeight: 48, padding: 10, borderRadius: 14, borderWidth: 1,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    buttonText: { fontSize: 15, fontWeight: '700' },
    footer: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingHorizontal: 20 },
    footerContent: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 8 },
    share: {
        minHeight: 50, borderRadius: 14, padding: 12,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    remove: {
        position: 'absolute', top: 8, right: 8, width: 44, height: 44, borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center',
    },
});
