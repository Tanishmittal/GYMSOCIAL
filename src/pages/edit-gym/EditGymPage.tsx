import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEditGymPage } from './useEditGymPage';

export function EditGymPage() {
    const insets = useSafeAreaInsets();
    const {
        formData,
        errors,
        isLoading,
        isSaving,
        updateField,
        pickLogo,
        pickBanner,
        pickGalleryPhotos,
        removeGalleryPhoto,
        handleSave,
        handleDelete,
        handleCancel,
    } = useEditGymPage();

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const errorColor = '#FF453A';

    if (isLoading) {
        return (
            <ThemedView style={[styles.loadingContainer, { backgroundColor }]}>
                <ActivityIndicator size="large" color={primaryColor} />
                <ThemedText style={[styles.loadingText, { color: secondaryText }]}>
                    Loading gym details...
                </ThemedText>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={[styles.container, { backgroundColor }]}>
            {/* Standard Screen Header */}
            <ScreenHeader
                title="Edit Gym"
                leftAction={{ icon: 'xmark', onPress: handleCancel }}
                rightActions={[
                    {
                        label: isSaving ? 'Saving...' : 'Save',
                        onPress: handleSave,
                        kind: 'primary',
                    },
                ]}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingBottom: Math.max(insets.bottom + 40, 60) },
                    ]}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* 1. BRANDING & MEDIA SECTION */}
                    <View style={[styles.card, { backgroundColor: cardColor, borderColor: borderColor }]}>
                        <View style={styles.cardHeader}>
                            <IconSymbol name="photo.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>Branding & Media</ThemedText>
                        </View>

                        {/* Cover Banner */}
                        <ThemedText style={styles.inputLabel}>Cover Banner (16:9)</ThemedText>
                        <TouchableOpacity
                            style={[styles.bannerContainer, { borderColor: borderColor, backgroundColor: 'rgba(255,255,255,0.03)' }]}
                            onPress={pickBanner}
                            activeOpacity={0.8}
                        >
                            {formData.headerUrl ? (
                                <Image source={{ uri: formData.headerUrl }} style={styles.bannerImage} />
                            ) : (
                                <View style={styles.emptyBanner}>
                                    <IconSymbol name="photo.fill" size={24} color={secondaryText} />
                                    <ThemedText style={[styles.uploadPrompt, { color: secondaryText }]}>
                                        Tap to upload gym cover photo
                                    </ThemedText>
                                </View>
                            )}
                            <View style={[styles.cameraBadge, { backgroundColor: primaryColor }]}>
                                <IconSymbol name="camera.fill" size={14} color={backgroundColor} />
                            </View>
                        </TouchableOpacity>

                        {/* Gym Logo */}
                        <View style={styles.logoRow}>
                            <TouchableOpacity
                                style={[styles.logoContainer, { borderColor: borderColor, backgroundColor: 'rgba(255,255,255,0.05)' }]}
                                onPress={pickLogo}
                                activeOpacity={0.8}
                            >
                                {formData.logoUrl ? (
                                    <Image source={{ uri: formData.logoUrl }} style={styles.logoImage} />
                                ) : (
                                    <IconSymbol name="dumbbell.fill" size={24} color={secondaryText} />
                                )}
                                <View style={[styles.logoCameraBadge, { backgroundColor: primaryColor }]}>
                                    <IconSymbol name="camera.fill" size={12} color={backgroundColor} />
                                </View>
                            </TouchableOpacity>
                            <View style={{ flex: 1, marginLeft: 14 }}>
                                <ThemedText style={styles.logoTitle}>Gym Logo / Icon</ThemedText>
                                <ThemedText style={[styles.logoSubtitle, { color: secondaryText }]}>
                                    Square 1:1 aspect ratio. Displayed on profile and search cards.
                                </ThemedText>
                            </View>
                        </View>

                        {/* Gallery Photos */}
                        <View style={{ marginTop: 12 }}>
                            <View style={styles.galleryHeader}>
                                <ThemedText style={styles.inputLabel}>Facility Gallery Photos</ThemedText>
                                <TouchableOpacity onPress={pickGalleryPhotos} style={styles.addPhotosBtn}>
                                    <IconSymbol name="plus" size={12} color={primaryColor} />
                                    <ThemedText style={[styles.addPhotosText, { color: primaryColor }]}>
                                        Add Photos
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>

                            {formData.gallery && formData.gallery.length > 0 ? (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryScroll}>
                                    {formData.gallery.map((uri, index) => (
                                        <View key={index} style={styles.galleryItem}>
                                            <Image source={{ uri }} style={styles.galleryImage} />
                                            <TouchableOpacity
                                                style={styles.galleryDeleteBadge}
                                                onPress={() => removeGalleryPhoto(index)}
                                            >
                                                <IconSymbol name="xmark" size={10} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                </ScrollView>
                            ) : (
                                <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                                    No gallery photos uploaded yet.
                                </ThemedText>
                            )}
                        </View>
                    </View>

                    {/* 2. BASIC INFORMATION SECTION */}
                    <View style={[styles.card, { backgroundColor: cardColor, borderColor: borderColor }]}>
                        <View style={styles.cardHeader}>
                            <IconSymbol name="building.2.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>Basic Information</ThemedText>
                        </View>

                        {/* Gym Name */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Gym Name *</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor: errors.name ? errorColor : borderColor },
                                ]}
                                placeholder="e.g. Iron Forge Athletics"
                                placeholderTextColor={secondaryText}
                                value={formData.name}
                                onChangeText={t => updateField('name', t)}
                            />
                            {!!errors.name && (
                                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                                    {errors.name}
                                </ThemedText>
                            )}
                        </View>

                        {/* Location */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Location / Full Address *</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor: errors.location ? errorColor : borderColor },
                                ]}
                                placeholder="e.g. 104 Fitness Blvd, Los Angeles, CA"
                                placeholderTextColor={secondaryText}
                                value={formData.location}
                                onChangeText={t => updateField('location', t)}
                            />
                            {!!errors.location && (
                                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                                    {errors.location}
                                </ThemedText>
                            )}
                        </View>

                        {/* Map Link */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Map link (optional)</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor: errors.mapUrl ? errorColor : borderColor },
                                ]}
                                placeholder="https://maps.google.com/..."
                                placeholderTextColor={secondaryText}
                                value={formData.mapUrl || ''}
                                onChangeText={t => updateField('mapUrl', t)}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="url"
                            />
                            {!!errors.mapUrl && (
                                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                                    {errors.mapUrl}
                                </ThemedText>
                            )}
                        </View>

                        {/* About Description */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>About / Overview</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    styles.multilineInput,
                                    { color: textColor, borderColor: borderColor },
                                ]}
                                placeholder="Describe what makes your gym special, training style, culture..."
                                placeholderTextColor={secondaryText}
                                multiline
                                value={formData.about}
                                onChangeText={t => updateField('about', t)}
                            />
                        </View>

                        {GYM_SUBSCRIPTIONS_ENABLED && <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Membership time zone</ThemedText>
                            <TextInput
                                style={[styles.input, { borderColor, color: textColor }]}
                                value={formData.membershipTimezone}
                                onChangeText={value => updateField('membershipTimezone', value)}
                                placeholder="Asia/Kolkata"
                                placeholderTextColor={secondaryText}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>}

                        {/* Operating Hours */}
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Operating Hours / Access</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor: borderColor }]}
                                placeholder="e.g. Mon-Fri 5am-11pm, Sat-Sun 6am-9pm (24/7 keycard)"
                                placeholderTextColor={secondaryText}
                                value={formData.hours}
                                onChangeText={t => updateField('hours', t)}
                            />
                        </View>
                    </View>

                    {/* 3. CONTACT & SOCIALS SECTION */}
                    <View style={[styles.card, { backgroundColor: cardColor, borderColor: borderColor }]}>
                        <View style={styles.cardHeader}>
                            <IconSymbol name="phone.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>Contact & Online Presence</ThemedText>
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Contact Phone</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor: errors.contactPhone ? errorColor : borderColor },
                                ]}
                                placeholder="e.g. (555) 234-5678"
                                placeholderTextColor={secondaryText}
                                keyboardType="phone-pad"
                                value={formData.contactPhone}
                                onChangeText={t => updateField('contactPhone', t)}
                            />
                            {!!errors.contactPhone && (
                                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                                    {errors.contactPhone}
                                </ThemedText>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Contact Email</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor: errors.contactEmail ? errorColor : borderColor },
                                ]}
                                placeholder="e.g. info@ironforge.com"
                                placeholderTextColor={secondaryText}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={formData.contactEmail}
                                onChangeText={t => updateField('contactEmail', t)}
                            />
                            {!!errors.contactEmail && (
                                <ThemedText style={[styles.errorText, { color: errorColor }]}>
                                    {errors.contactEmail}
                                </ThemedText>
                            )}
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Website</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor: borderColor }]}
                                placeholder="e.g. https://ironforgeathletics.com"
                                placeholderTextColor={secondaryText}
                                keyboardType="url"
                                autoCapitalize="none"
                                value={formData.website}
                                onChangeText={t => updateField('website', t)}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.inputLabel}>Instagram Handle</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor: borderColor }]}
                                placeholder="e.g. @ironforgegym"
                                placeholderTextColor={secondaryText}
                                autoCapitalize="none"
                                value={formData.instagram}
                                onChangeText={t => updateField('instagram', t)}
                            />
                        </View>
                    </View>

                    {/* 4. DANGER ZONE */}
                    <View style={[styles.card, { backgroundColor: cardColor, borderColor: 'rgba(255,69,58,0.3)' }]}>
                        <View style={styles.cardHeader}>
                            <IconSymbol name="trash" size={16} color={errorColor} />
                            <ThemedText style={[styles.cardTitle, { color: errorColor }]}>
                                Danger Zone
                            </ThemedText>
                        </View>
                        <ThemedText style={[styles.dangerNotice, { color: secondaryText }]}>
                            Permanently delete this gym profile, associated records, schedules and photos.
                        </ThemedText>
                        <TouchableOpacity
                            onPress={handleDelete}
                            style={[styles.deleteButton, { borderColor: errorColor }]}
                        >
                            <IconSymbol name="trash" size={14} color={errorColor} />
                            <ThemedText style={[styles.deleteButtonText, { color: errorColor }]}>
                                Delete Gym Profile
                            </ThemedText>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
    },
    scrollContent: {
        padding: 16,
        gap: 18,
    },
    card: {
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
        gap: 14,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    inputGroup: {
        gap: 6,
    },
    inputLabel: {
        fontSize: 12,
        fontWeight: '700',
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
    },
    multilineInput: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    errorText: {
        fontSize: 11,
        fontWeight: '600',
        marginTop: 2,
    },
    bannerContainer: {
        height: 140,
        borderRadius: 14,
        borderWidth: 1,
        overflow: 'hidden',
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bannerImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    emptyBanner: {
        alignItems: 'center',
        gap: 6,
    },
    uploadPrompt: {
        fontSize: 12,
    },
    cameraBadge: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
    },
    logoContainer: {
        width: 64,
        height: 64,
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    logoImage: {
        width: '100%',
        height: '100%',
    },
    logoCameraBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoTitle: {
        fontSize: 14,
        fontWeight: '700',
    },
    logoSubtitle: {
        fontSize: 11,
        lineHeight: 16,
        marginTop: 2,
    },
    galleryHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    addPhotosBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    addPhotosText: {
        fontSize: 12,
        fontWeight: '700',
    },
    galleryScroll: {
        gap: 8,
    },
    galleryItem: {
        width: 74,
        height: 74,
        borderRadius: 10,
        overflow: 'hidden',
        position: 'relative',
    },
    galleryImage: {
        width: '100%',
        height: '100%',
    },
    galleryDeleteBadge: {
        position: 'absolute',
        top: 4,
        right: 4,
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: 'rgba(0,0,0,0.7)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyNote: {
        fontSize: 12,
        fontStyle: 'italic',
    },
    dangerNotice: {
        fontSize: 12,
        lineHeight: 18,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        marginTop: 4,
    },
    deleteButtonText: {
        fontSize: 13,
        fontWeight: '700',
    },
});
