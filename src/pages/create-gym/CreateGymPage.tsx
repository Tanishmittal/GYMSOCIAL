import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GymProfileContent } from '@/widgets/gym-profile/gym-profile-content';
import React, { useEffect } from 'react';
import { ActivityIndicator, BackHandler, Image, LayoutAnimation, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, UIManager, View } from 'react-native';
import { STEP_TITLES, STEPS, useCreateGymPage } from './useCreateGymPage';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function CreateGymPage() {
    const {
        currentStepIndex,
        isPreviewing,
        setIsPreviewing,
        formData,
        currentStep,
        isLastStep,
        handleNext,
        handleBack,
        handleSubmit,
        updateField,
        getPreviewData,
        isEditMode,
        isLoading,
    } = useCreateGymPage();

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const placeholderColor = useThemeColor({}, 'tabIconDefault');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // Intercept Android hardware back button
    useEffect(() => {
        const onBackPress = () => {
            if (isPreviewing) {
                setIsPreviewing(false);
                return true;
            }
            if (currentStepIndex > 0) {
                handleBack();
                return true;
            }
            return false;
        };
        const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => subscription.remove();
    }, [currentStepIndex, isPreviewing, handleBack, setIsPreviewing]);

    if (isLoading) {
        return (
            <AppShell hideHeaderOnMobile>
                <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                    <ActivityIndicator size="large" color={primaryColor} />
                    <ThemedText style={{ marginTop: 12 }}>Loading Profile...</ThemedText>
                </View>
            </AppShell>
        );
    }

    const pickImage = async (field: 'logoUrl' | 'headerUrl' | 'gallery') => {
        const { launchImageLibraryAsync, MediaTypeOptions } = await import('expo-image-picker');
        let result = await launchImageLibraryAsync({
            mediaTypes: MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: field === 'logoUrl' ? [1, 1] : [16, 9],
            quality: 0.8,
        });
        if (!result.canceled) {
            const uri = result.assets[0].uri;
            if (field === 'gallery') {
                updateField('gallery', [...formData.gallery, uri]);
            } else {
                updateField(field, uri);
            }
        }
    };

    const renderInput = (label: string, field: keyof typeof formData, placeholder: string, multiline = false, keyboardType: any = 'default') => (
        <View style={{ marginBottom: 16 }}>
            <ThemedText style={styles.inputLabel}>{label}</ThemedText>
            <TextInput
                style={[styles.input, multiline && styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                placeholder={placeholder}
                placeholderTextColor={placeholderColor}
                value={formData[field] as string}
                onChangeText={t => updateField(field, t)}
                multiline={multiline}
                numberOfLines={multiline ? 3 : 1}
                keyboardType={keyboardType}
            />
        </View>
    );

    const MediaUploader = ({ label, value, type }: { label: string, value: string | string[], type: 'single' | 'gallery' }) => {
        const isGallery = type === 'gallery';
        const hasValue = isGallery ? (value as string[]).length > 0 : !!value;
        const fieldName = label.toLowerCase().includes('logo') ? 'logoUrl' : label.toLowerCase().includes('cover') ? 'headerUrl' : 'gallery';

        return (
            <View style={{ marginBottom: 20 }}>
                <ThemedText style={styles.inputLabel}>{label}</ThemedText>
                {!hasValue && (
                    <TouchableOpacity onPress={() => pickImage(fieldName as any)} style={[styles.uploadPlaceholder, { borderColor, borderStyle: 'dashed', backgroundColor: cardColor }]}>
                        <IconSymbol name="camera.fill" size={28} color={placeholderColor} />
                        <ThemedText style={{ color: placeholderColor, marginTop: 8, fontSize: 13 }}>{isGallery ? 'Add Photos' : 'Upload Image'}</ThemedText>
                    </TouchableOpacity>
                )}
                {hasValue && !isGallery && (
                    <TouchableOpacity onPress={() => pickImage(fieldName as any)} style={{ borderRadius: 12, overflow: 'hidden', height: 200, borderWidth: 1, borderColor }}>
                        <Image source={{ uri: value as string }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                        <View style={{ position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, padding: 8 }}>
                            <IconSymbol name="pencil" size={16} color="#fff" />
                        </View>
                    </TouchableOpacity>
                )}
                {isGallery && hasValue && (
                    <View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                            {(value as string[]).map((uri, idx) => (
                                <View key={idx} style={{ width: 100, height: 100, borderRadius: 8, overflow: 'hidden', backgroundColor: cardColor, borderWidth: 1, borderColor }}>
                                    <Image source={{ uri }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                                    <TouchableOpacity
                                        style={{ position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}
                                        onPress={() => updateField('gallery', (value as string[]).filter((_, i) => i !== idx))}
                                    >
                                        <IconSymbol name="xmark" size={12} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                        <TouchableOpacity onPress={() => pickImage('gallery')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <IconSymbol name="plus.circle.fill" size={20} color={primaryColor} />
                            <ThemedText style={{ color: primaryColor, fontWeight: '600' }}>Add More</ThemedText>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    const renderStepContent = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        switch (currentStep) {
            case 'info':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.title}>Essentials</ThemedText>
                        {renderInput('Gym Name', 'name', 'e.g. Iron Peak Fitness')}
                        {renderInput('Location', 'location', 'e.g. Los Angeles, CA')}
                        {renderInput('Operating Hours', 'hours', 'e.g. 24/7 or 6AM - 10PM')}
                        {renderInput('About (Bio)', 'about', 'Tell us about your gym...', true)}
                        <ThemedText style={styles.divider}>Contact</ThemedText>
                        <View style={styles.rowInputs}>
                            <View style={styles.halfInput}>{renderInput('Phone', 'contactPhone', '(555) 123-4567', false, 'phone-pad')}</View>
                            <View style={styles.halfInput}>{renderInput('Email', 'contactEmail', 'gym@email.com', false, 'email-address')}</View>
                        </View>
                        {renderInput('Website', 'website', 'https://...')}
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginTop: 8 }}>
                            Amenities, classes, plans, trainers & FAQ can be added from your gym profile after publishing.
                        </ThemedText>
                    </View>
                );
            case 'media':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.title}>Visual Identity</ThemedText>
                        <MediaUploader label="Logo" value={formData.logoUrl} type="single" />
                        <MediaUploader label="Cover Image" value={formData.headerUrl} type="single" />
                        <MediaUploader label="Gallery" value={formData.gallery} type="gallery" />
                    </View>
                );
            default: return null;
        }
    };

    if (isPreviewing) {
        return (
            <AppShell hideHeaderOnMobile>
                <ThemedView style={styles.container}>
                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <TouchableOpacity onPress={() => setIsPreviewing(false)} style={styles.backButton}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}><IconSymbol name="chevron.left" size={24} color={textColor} /><ThemedText>Edit</ThemedText></View>
                        </TouchableOpacity>
                        <ThemedText style={styles.headerTitle}>Preview Profile</ThemedText>
                        <TouchableOpacity onPress={handleSubmit}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>{isLastStep ? 'Publish' : 'Save'}</ThemedText></TouchableOpacity>
                    </View>
                    <GymProfileContent data={{ ...getPreviewData(), imageUrl: getPreviewData().headerUrl || '', distance: '0 mi', tags: ['Gym'], equipment: (getPreviewData().equipment || []).map((e: any) => typeof e === 'string' ? e : e.name || '') }} />
                </ThemedView>
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile>
            <ThemedView style={styles.container}>
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <TouchableOpacity onPress={handleBack} style={styles.backButton}><IconSymbol name="chevron.left" size={24} color={textColor} /></TouchableOpacity>
                    <ThemedText style={styles.headerTitle}>{isEditMode ? 'Edit Gym' : 'Create Gym'}</ThemedText>
                    {isEditMode ? (
                        <TouchableOpacity onPress={handleSubmit}>
                            <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText>
                        </TouchableOpacity>
                    ) : (
                        <View style={{ width: 24 }} />
                    )}
                </View>
                <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
                    <View style={{ flexDirection: 'row', gap: 4, marginBottom: 8 }}>{STEPS.map((_, i) => (<View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= currentStepIndex ? primaryColor : borderColor }} />))}</View>
                    <ThemedText style={{ color: primaryColor, fontWeight: '600', fontSize: 12 }}>Step {currentStepIndex + 1}: {STEP_TITLES[currentStep]}</ThemedText>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>{renderStepContent()}</ScrollView>
                <View style={[styles.footer, { borderTopColor: borderColor, backgroundColor: cardColor }]}>
                    <TouchableOpacity onPress={handleBack} style={styles.footerButton}><ThemedText>Back</ThemedText></TouchableOpacity>
                    <TouchableOpacity onPress={handleNext} style={[styles.footerButton, styles.nextButton, { backgroundColor: primaryColor }]}><ThemedText style={styles.nextButtonText}>{isLastStep ? 'Preview' : 'Next'}</ThemedText></TouchableOpacity>
                </View>
            </ThemedView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1 },
    headerTitle: { fontSize: 16, fontWeight: 'bold' },
    backButton: { padding: 4 },
    scrollContent: { padding: 20, paddingBottom: 120 },
    formSection: { gap: 16 },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
    divider: { fontSize: 18, fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
    sectionHeader: { fontSize: 16, fontWeight: '600', marginTop: 12, marginBottom: 8 },
    inputContainer: { marginBottom: 16 },
    inputLabel: { fontSize: 14, fontWeight: '500', marginBottom: 6, marginLeft: 2 },
    input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16 },
    textArea: { minHeight: 80, textAlignVertical: 'top' },
    rowInputs: { flexDirection: 'row', gap: 12 },
    halfInput: { flex: 1 },
    footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, paddingBottom: 42, borderTopWidth: 1, position: 'absolute', bottom: 0, left: 0, right: 0 },
    footerButton: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: 8, minWidth: 80, alignItems: 'center' },
    nextButton: { minWidth: 120 },
    nextButtonText: { color: '#fff', fontWeight: 'bold' },
    uploadPlaceholder: { borderWidth: 1, borderRadius: 12, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    uploadPreview: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    chipContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
    emptyState: { borderWidth: 1, borderRadius: 12, padding: 16, alignItems: 'center', justifyContent: 'center' },
    listItem: { padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
    miniForm: { padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 16 }
});
