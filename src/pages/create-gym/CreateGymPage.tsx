import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GymProfileContent } from '@/widgets/gym-profile/gym-profile-content';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import {
    ActivityIndicator,
    BackHandler,
    Image,
    KeyboardAvoidingView,
    LayoutAnimation,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    UIManager,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { STEP_TITLES, STEPS, useCreateGymPage } from './useCreateGymPage';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const POPULAR_AMENITIES = [
    '24/7 Access',
    'Sauna',
    'CrossFit',
    'Swimming Pool',
    'Personal Training',
    'Showers',
    'Free Weights',
    'Cardio Deck',
    'Juice Bar',
    'Lockers',
    'WiFi',
    'Free Parking',
];

export function CreateGymPage() {
    const insets = useSafeAreaInsets();
    const {
        currentStepIndex,
        isPreviewing,
        setIsPreviewing,
        formData,
        errors,
        currentStep,
        isLastStep,
        handleNext,
        handleBack,
        handleSubmit,
        updateField,
        toggleSelection,
        getPreviewData,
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
                    <ThemedText style={{ marginTop: 12, fontWeight: '600' }}>Publishing Gym...</ThemedText>
                </View>
            </AppShell>
        );
    }

    const pickImage = async (field: 'logoUrl' | 'headerUrl' | 'gallery') => {
        const { launchImageLibraryAsync, MediaTypeOptions } = await import('expo-image-picker');
        const result = await launchImageLibraryAsync({
            mediaTypes: MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: field === 'logoUrl' ? [1, 1] : [16, 9],
            quality: 0.85,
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

    const handleAmenityPress = (amenity: string) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        toggleSelection('amenities', amenity);
    };

    const renderInput = (
        label: string,
        field: keyof typeof formData,
        placeholder: string,
        iconName?: string,
        multiline = false,
        keyboardType: any = 'default',
        isRequired = false
    ) => {
        const error = errors[field];
        return (
            <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                    {iconName && (
                        <IconSymbol name={iconName as any} size={14} color={secondaryText} />
                    )}
                    <ThemedText style={styles.inputLabel}>{label}</ThemedText>
                    {isRequired && <ThemedText style={styles.requiredAsterisk}>*</ThemedText>}
                </View>
                <TextInput
                    style={[
                        styles.input,
                        multiline && styles.textArea,
                        {
                            color: textColor,
                            borderColor: error ? '#FF3B30' : borderColor,
                            backgroundColor: cardColor,
                        },
                    ]}
                    placeholder={placeholder}
                    placeholderTextColor={placeholderColor}
                    value={formData[field] as string}
                    onChangeText={t => updateField(field, t)}
                    multiline={multiline}
                    numberOfLines={multiline ? 3 : 1}
                    keyboardType={keyboardType}
                />
                {error ? (
                    <ThemedText style={styles.errorText}>{error}</ThemedText>
                ) : null}
            </View>
        );
    };

    const renderProgressBar = () => (
        <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
                <ThemedText style={styles.progressStepTitle}>
                    {`Step ${currentStepIndex + 1} of ${STEPS.length}: ${STEP_TITLES[currentStep]}`}
                </ThemedText>
            </View>
            <View style={styles.progressBarTrack}>
                {STEPS.map((step, idx) => (
                    <View
                        key={step}
                        style={[
                            styles.progressBarSegment,
                            {
                                backgroundColor: idx <= currentStepIndex ? primaryColor : 'rgba(255,255,255,0.12)',
                            },
                        ]}
                    />
                ))}
            </View>
        </View>
    );

    const renderStepContent = () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        switch (currentStep) {
            case 'info':
                return (
                    <View style={styles.formSection}>
                        {/* Group 1: Basic Information */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="dumbbell.fill" size={16} color={primaryColor} />
                                <ThemedText style={styles.groupTitle}>Basic Information</ThemedText>
                            </View>
                            {renderInput('Gym Name', 'name', 'e.g. Iron Peak Athletics', 'dumbbell.fill', false, 'default', true)}
                            {renderInput('Location / Address', 'location', 'e.g. 124 Main St, Downtown', 'location.fill', false, 'default', true)}
                            {renderInput('Operating Hours', 'hours', 'e.g. 24/7 or 6:00 AM – 10:00 PM', 'timer')}
                            {renderInput('About Gym (Bio)', 'about', 'Describe your equipment, community, and vibe...', 'doc.text.fill', true)}
                        </View>

                        {/* Group 2: Amenities Selector */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="sparkles" size={16} color={primaryColor} />
                                <View style={{ flex: 1 }}>
                                    <ThemedText style={styles.groupTitle}>Amenities & Features</ThemedText>
                                    <ThemedText style={styles.groupSubtitle}>Select all that apply to highlight on your card</ThemedText>
                                </View>
                            </View>
                            <View style={styles.amenitiesGrid}>
                                {POPULAR_AMENITIES.map((amenity) => {
                                    const isSelected = formData.amenities?.includes(amenity);
                                    return (
                                        <Pressable
                                            key={amenity}
                                            onPress={() => handleAmenityPress(amenity)}
                                            style={[
                                                styles.amenityChip,
                                                {
                                                    backgroundColor: isSelected ? 'rgba(255,94,58,0.15)' : 'rgba(255,255,255,0.03)',
                                                    borderColor: isSelected ? primaryColor : borderColor,
                                                },
                                            ]}
                                        >
                                            <IconSymbol
                                                name={isSelected ? 'checkmark.circle.fill' : 'plus.circle.fill'}
                                                size={14}
                                                color={isSelected ? primaryColor : secondaryText}
                                            />
                                            <ThemedText
                                                style={[
                                                    styles.amenityText,
                                                    {
                                                        color: isSelected ? primaryColor : textColor,
                                                        fontWeight: isSelected ? '700' : '500',
                                                    },
                                                ]}
                                            >
                                                {amenity}
                                            </ThemedText>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>

                        {/* Group 3: Contact & Links */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="envelope.fill" size={16} color={primaryColor} />
                                <ThemedText style={styles.groupTitle}>Contact & Online Presence</ThemedText>
                            </View>
                            <View style={styles.rowInputs}>
                                <View style={styles.halfInput}>
                                    {renderInput('Phone', 'contactPhone', '(555) 019-2831', 'phone.fill', false, 'phone-pad')}
                                </View>
                                <View style={styles.halfInput}>
                                    {renderInput('Email', 'contactEmail', 'info@gym.com', 'envelope.fill', false, 'email-address')}
                                </View>
                            </View>
                            {renderInput('Website', 'website', 'https://yourgym.com', 'link')}
                            {renderInput('Instagram Handle', 'instagram', '@yourgym', 'camera.fill')}
                        </View>
                    </View>
                );

            case 'media':
                return (
                    <View style={styles.formSection}>
                        {/* Logo Upload Card */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="photo.fill" size={16} color={primaryColor} />
                                <View style={{ flex: 1 }}>
                                    <ThemedText style={styles.groupTitle}>Gym Logo</ThemedText>
                                    <ThemedText style={styles.groupSubtitle}>Square 1:1 format recommended</ThemedText>
                                </View>
                            </View>
                            {formData.logoUrl ? (
                                <View style={styles.uploadedLogoWrapper}>
                                    <Image source={{ uri: formData.logoUrl }} style={styles.uploadedLogo} />
                                    <TouchableOpacity
                                        style={styles.changeMediaButton}
                                        onPress={() => pickImage('logoUrl')}
                                    >
                                        <IconSymbol name="pencil" size={14} color="#FFF" />
                                        <ThemedText style={styles.changeMediaText}>Change Logo</ThemedText>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    onPress={() => pickImage('logoUrl')}
                                    style={[styles.uploadBox, { borderColor, backgroundColor: 'rgba(255,255,255,0.02)' }]}
                                >
                                    <IconSymbol name="camera.fill" size={26} color={placeholderColor} />
                                    <ThemedText style={styles.uploadBoxTitle}>Upload Logo</ThemedText>
                                    <ThemedText style={styles.uploadBoxSubtitle}>PNG or JPG up to 5MB</ThemedText>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Cover Image Upload Card */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="photo.fill" size={16} color={primaryColor} />
                                <View style={{ flex: 1 }}>
                                    <ThemedText style={styles.groupTitle}>Cover Banner</ThemedText>
                                    <ThemedText style={styles.groupSubtitle}>Landscape 16:9 banner image</ThemedText>
                                </View>
                            </View>
                            {formData.headerUrl ? (
                                <View style={styles.uploadedBannerWrapper}>
                                    <Image source={{ uri: formData.headerUrl }} style={styles.uploadedBanner} />
                                    <TouchableOpacity
                                        style={styles.changeBannerButton}
                                        onPress={() => pickImage('headerUrl')}
                                    >
                                        <IconSymbol name="pencil" size={14} color="#FFF" />
                                        <ThemedText style={styles.changeMediaText}>Change Cover</ThemedText>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    onPress={() => pickImage('headerUrl')}
                                    style={[styles.uploadBannerBox, { borderColor, backgroundColor: 'rgba(255,255,255,0.02)' }]}
                                >
                                    <IconSymbol name="photo.fill" size={30} color={placeholderColor} />
                                    <ThemedText style={styles.uploadBoxTitle}>Upload Cover Banner</ThemedText>
                                    <ThemedText style={styles.uploadBoxSubtitle}>Featured at the top of your gym profile</ThemedText>
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Gallery Upload Card */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeader}>
                                <IconSymbol name="photo" size={16} color={primaryColor} />
                                <View style={{ flex: 1 }}>
                                    <ThemedText style={styles.groupTitle}>Photo Gallery</ThemedText>
                                    <ThemedText style={styles.groupSubtitle}>Showcase your facility, equipment, and classes</ThemedText>
                                </View>
                            </View>
                            {formData.gallery && formData.gallery.length > 0 && (
                                <View style={styles.galleryGrid}>
                                    {formData.gallery.map((uri, idx) => (
                                        <View key={idx} style={[styles.galleryThumbWrapper, { borderColor }]}>
                                            <Image source={{ uri }} style={styles.galleryThumb} />
                                            <TouchableOpacity
                                                style={styles.galleryDeleteButton}
                                                onPress={() => updateField('gallery', formData.gallery.filter((_, i) => i !== idx))}
                                            >
                                                <IconSymbol name="xmark" size={10} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                </View>
                            )}
                            <TouchableOpacity
                                onPress={() => pickImage('gallery')}
                                style={[styles.addPhotosButton, { borderColor }]}
                            >
                                <IconSymbol name="plus.circle.fill" size={18} color={primaryColor} />
                                <ThemedText style={[styles.addPhotosText, { color: primaryColor }]}>
                                    {formData.gallery?.length > 0 ? 'Add More Photos' : 'Add Gallery Photos'}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>
                );

            default:
                return null;
        }
    };

    if (isPreviewing) {
        return (
            <AppShell hideHeaderOnMobile>
                <ThemedView style={styles.container}>
                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <TouchableOpacity onPress={() => setIsPreviewing(false)} style={styles.backButton}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <IconSymbol name="chevron.left" size={20} color={textColor} />
                                <ThemedText style={{ fontWeight: '700' }}>Edit</ThemedText>
                            </View>
                        </TouchableOpacity>
                        <ThemedText style={styles.headerTitle}>Preview Profile</ThemedText>
                        <TouchableOpacity
                            onPress={handleSubmit}
                            style={[styles.publishHeaderButton, { backgroundColor: primaryColor }]}
                        >
                            <ThemedText style={[styles.publishHeaderButtonText, { color: backgroundColor }]}>
                                Publish Gym
                            </ThemedText>
                        </TouchableOpacity>
                    </View>
                    <GymProfileContent
                        data={{
                            ...getPreviewData(),
                            imageUrl: getPreviewData().headerUrl || '',
                            distance: '0 mi',
                            tags: ['Gym'],
                        } as any}
                    />
                </ThemedView>
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ThemedView style={styles.container}>
                    {/* Top Header */}
                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                            <IconSymbol name="chevron.left" size={22} color={textColor} />
                        </TouchableOpacity>
                        <ThemedText style={styles.headerTitle}>
                            Register Your Gym
                        </ThemedText>
                        <View style={{ width: 32 }} />
                    </View>

                    {/* Progress Indicator */}
                    {renderProgressBar()}

                    {/* Content ScrollView */}
                    <ScrollView
                        contentContainerStyle={[styles.content, { paddingBottom: 110 + insets.bottom }]}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {renderStepContent()}
                    </ScrollView>

                    {/* Fixed Footer CTA */}
                    <View
                        style={[
                            styles.footer,
                            {
                                borderTopColor: borderColor,
                                backgroundColor,
                                paddingBottom: Math.max(16, insets.bottom + 8),
                            },
                        ]}
                    >
                        <TouchableOpacity
                            style={[styles.nextButton, { backgroundColor: primaryColor }]}
                            activeOpacity={0.88}
                            onPress={handleNext}
                        >
                            <ThemedText style={[styles.nextButtonText, { color: backgroundColor }]}>
                                {isLastStep ? 'Preview & Publish' : 'Continue'}
                            </ThemedText>
                            <IconSymbol name="chevron.right" size={16} color={backgroundColor} />
                        </TouchableOpacity>
                    </View>
                </ThemedView>
            </KeyboardAvoidingView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    publishHeaderButton: {
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 12,
    },
    publishHeaderButtonText: {
        color: '#ffffffff',
        fontSize: 13,
        fontWeight: '800',
    },
    progressContainer: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 8,
    },
    progressHeader: {
        marginBottom: 8,
    },
    progressStepTitle: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.4,
        textTransform: 'uppercase',
        opacity: 0.7,
    },
    progressBarTrack: {
        flexDirection: 'row',
        gap: 8,
    },
    progressBarSegment: {
        flex: 1,
        height: 4,
        borderRadius: 2,
    },
    content: {
        padding: 16,
    },
    formSection: {
        gap: 16,
    },
    cardGroup: {
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
        gap: 12,
    },
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 4,
    },
    groupTitle: {
        fontSize: 16,
        fontWeight: '800',
    },
    groupSubtitle: {
        fontSize: 12,
        opacity: 0.65,
        marginTop: 2,
    },
    inputGroup: {
        marginBottom: 4,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 6,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '700',
    },
    requiredAsterisk: {
        color: '#FF3B30',
        fontSize: 13,
        fontWeight: '800',
    },
    errorText: {
        color: '#FF3B30',
        fontSize: 11,
        fontWeight: '600',
        marginTop: 4,
        marginLeft: 2,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 11,
        fontSize: 14,
    },
    textArea: {
        height: 85,
        textAlignVertical: 'top',
    },
    rowInputs: {
        flexDirection: 'row',
        gap: 10,
    },
    halfInput: {
        flex: 1,
    },
    amenitiesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    amenityChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
    },
    amenityText: {
        fontSize: 12,
    },
    uploadBox: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        paddingVertical: 24,
        gap: 6,
    },
    uploadBoxTitle: {
        fontSize: 14,
        fontWeight: '700',
        marginTop: 4,
    },
    uploadBoxSubtitle: {
        fontSize: 11,
        opacity: 0.6,
    },
    uploadedLogoWrapper: {
        alignItems: 'center',
        gap: 10,
    },
    uploadedLogo: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.2)',
    },
    changeMediaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
    },
    changeMediaText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '600',
    },
    uploadBannerBox: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        height: 140,
        gap: 6,
    },
    uploadedBannerWrapper: {
        borderRadius: 14,
        overflow: 'hidden',
        position: 'relative',
        height: 150,
    },
    uploadedBanner: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    changeBannerButton: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(0,0,0,0.65)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
    },
    galleryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    galleryThumbWrapper: {
        width: 80,
        height: 80,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        position: 'relative',
    },
    galleryThumb: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    galleryDeleteButton: {
        position: 'absolute',
        top: 4,
        right: 4,
        backgroundColor: 'rgba(0,0,0,0.7)',
        width: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addPhotosButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderStyle: 'dashed',
        marginTop: 4,
    },
    addPhotosText: {
        fontSize: 13,
        fontWeight: '700',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        paddingTop: 12,
        borderTopWidth: 1,
    },
    nextButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 16,
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
    },
    nextButtonText: {
        color: '#ffffffff',
        fontSize: 15,
        fontWeight: '800',
    },
});
