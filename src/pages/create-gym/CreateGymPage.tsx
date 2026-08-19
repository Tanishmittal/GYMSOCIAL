import { AMENITIES_LIST, EQUIPMENT_LIST } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GymProfileContent } from '@/widgets/gym-profile/gym-profile-content';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, LayoutAnimation, Platform, ScrollView, StyleSheet, TextInput, TouchableOpacity, UIManager, useWindowDimensions, View } from 'react-native';
import { STEP_TITLES, STEPS, useCreateGymPage } from './useCreateGymPage';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

// --- Helper Components Moved Outside ---

const ChipInput = ({ label, items, onUpdate, placeholder, primaryColor, borderColor, cardColor, textColor, placeholderColor }: any) => {
    const [text, setText] = useState('');
    const itemList = Array.isArray(items) ? items : (items ? items.split(',').map((s: string) => s.trim()).filter(Boolean) : []);

    const addChip = () => {
        if (text.trim()) {
            const newItems = [...itemList, text.trim()];
            onUpdate(Array.isArray(items) ? newItems : newItems.join(', '));
            setText('');
        }
    };

    const removeChip = (index: number) => {
        const newItems = itemList.filter((_: any, i: number) => i !== index);
        onUpdate(Array.isArray(items) ? newItems : newItems.join(', '));
    };

    return (
        <View style={styles.inputContainer}>
            <ThemedText style={styles.inputLabel}>{label}</ThemedText>
            <View style={[styles.input, { borderColor, backgroundColor: cardColor, flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }]}>
                <TextInput
                    style={{ flex: 1, color: textColor, fontSize: 16 }}
                    placeholder={placeholder}
                    placeholderTextColor={placeholderColor}
                    value={text}
                    onChangeText={setText}
                    onSubmitEditing={addChip}
                    blurOnSubmit={false}
                />
                <TouchableOpacity onPress={addChip} disabled={!text.trim()}>
                    <IconSymbol name="plus.circle.fill" size={24} color={text.trim() ? primaryColor : placeholderColor} />
                </TouchableOpacity>
            </View>
            <View style={[styles.chipContainer, { marginTop: 8 }]}>
                {itemList.map((item: string, index: number) => (
                    <TouchableOpacity key={index} onPress={() => removeChip(index)} style={[styles.chip, { backgroundColor: primaryColor + '15', borderColor: primaryColor }]}>
                        <ThemedText style={{ color: primaryColor, fontSize: 13 }}>{item}</ThemedText>
                        <IconSymbol name="xmark" size={14} color={primaryColor} />
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
};

const DynamicList = ({ label, items, onAdd, renderItem, buttonText = "Add Item", primaryColor, borderColor, cardColor, secondaryText }: any) => {
    return (
        <View style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <ThemedText style={styles.sectionHeader}>{label}</ThemedText>
                <TouchableOpacity onPress={onAdd} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <IconSymbol name="plus.circle.fill" size={20} color={primaryColor} />
                    <ThemedText style={{ color: primaryColor, fontWeight: '600' }}>{buttonText}</ThemedText>
                </TouchableOpacity>
            </View>

            {(!items || items.length === 0) && (
                <View style={[styles.emptyState, { borderColor, borderStyle: 'dashed' }]}>
                    <ThemedText style={{ color: secondaryText }}>No items added yet</ThemedText>
                </View>
            )}

            {items.map((item: any, index: number) => (
                <View key={index} style={[styles.listItem, { backgroundColor: cardColor, borderColor }]}>
                    {renderItem(item, index)}
                </View>
            ))}
        </View>
    );
};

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
        toggleSelection,
        getPreviewData,
        isEditMode,
        isLoading,
    } = useCreateGymPage();

    const { width } = useWindowDimensions();
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const placeholderColor = useThemeColor({}, 'tabIconDefault');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    // Sub-states moved to the top
    const [tempPricing, setTempPricing] = useState({ name: '', price: '', period: 'month' });
    const [addingPricing, setAddingPricing] = useState(false);
    const [tempClass, setTempClass] = useState({ time: '', name: '' });
    const [addingClass, setAddingClass] = useState(false);
    const [tempEvent, setTempEvent] = useState({ title: '', date: '' });
    const [addingEvent, setAddingEvent] = useState(false);
    const [tempFaq, setTempFaq] = useState({ question: '', answer: '' });
    const [addingFaq, setAddingFaq] = useState(false);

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

    const handleDelete = () => {
        const { Alert, GymService } = require('react-native'); // Dynamically import to avoid cyclic deps if any, or just import regularly
        // Actually importing properly at top is better, but let's stick to adding the function here
        Alert.alert(
            "Delete Gym",
            "Are you sure you want to delete this gym? This action cannot be undone.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        // Assuming we have GymService imported (we need to check imports)
                        // And router to navigate back
                        const { GymService } = require('@/services/gym.service');
                        const result = await GymService.deleteGym((formData as any).id);
                        // Wait, formData might not have ID directly if it's form data type. 
                        // Let's check useCreateGymPage for ID access.
                    }
                }
            ]
        );
    };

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

    // Helper functions
    const addPricing = () => {
        if (tempPricing.name && tempPricing.price) {
            updateField('pricing', [...formData.pricing, { ...tempPricing }]);
            setTempPricing({ name: '', price: '', period: 'month' });
            setAddingPricing(false);
        }
    };

    const removePricing = (index: number) => {
        updateField('pricing', formData.pricing.filter((_, i) => i !== index));
    };

    const editPricing = (index: number) => {
        const item = formData.pricing[index];
        setTempPricing({ ...item });
        removePricing(index);
        setAddingPricing(true);
    };

    const addFaq = () => {
        if (tempFaq.question && tempFaq.answer) {
            updateField('faqs', [...formData.faqs, { ...tempFaq }]);
            setTempFaq({ question: '', answer: '' });
            setAddingFaq(false);
        }
    };

    const removeFaq = (index: number) => {
        updateField('faqs', formData.faqs.filter((_, i) => i !== index));
    };

    const editFaq = (index: number) => {
        const item = formData.faqs[index];
        setTempFaq({ ...item });
        removeFaq(index);
        setAddingFaq(true);
    };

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
                        <ThemedText style={styles.title}>Essentials & Team</ThemedText>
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
                        <ThemedText style={styles.divider}>Membership & Staff</ThemedText>
                        <DynamicList
                            label="Membership Plans"
                            items={formData.pricing}
                            buttonText="Add Plan"
                            onAdd={() => setAddingPricing(true)}
                            primaryColor={primaryColor}
                            borderColor={borderColor}
                            cardColor={cardColor}
                            secondaryText={secondaryText}
                            renderItem={(item: any, index: number) => (
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                                    <View>
                                        <ThemedText style={{ fontWeight: 'bold' }}>{item.name}</ThemedText>
                                        <ThemedText style={{ color: secondaryText, fontSize: 13 }}>${item.price} / {item.period}</ThemedText>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <TouchableOpacity onPress={() => editPricing(index)}>
                                            <IconSymbol name="pencil" size={18} color={primaryColor} />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => removePricing(index)}>
                                            <IconSymbol name="trash" size={18} color={secondaryText} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        />
                        {addingPricing && (
                            <View style={[styles.miniForm, { backgroundColor: cardColor, borderColor }]}>
                                <ThemedText style={{ fontWeight: 'bold', marginBottom: 12 }}>Add New Plan</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, marginBottom: 8, borderColor }]}
                                    placeholder="Plan Name"
                                    placeholderTextColor={placeholderColor}
                                    value={tempPricing.name}
                                    onChangeText={t => setTempPricing(prev => ({ ...prev, name: t }))}
                                />
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <TextInput style={[styles.input, { flex: 1, color: textColor, borderColor }]} placeholder="Price" placeholderTextColor={placeholderColor} keyboardType="numeric" value={tempPricing.price} onChangeText={t => setTempPricing(prev => ({ ...prev, price: t }))} />
                                    <TextInput style={[styles.input, { flex: 1, color: textColor, borderColor }]} placeholder="Period" placeholderTextColor={placeholderColor} value={tempPricing.period} onChangeText={t => setTempPricing(prev => ({ ...prev, period: t }))} />
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                                    <TouchableOpacity onPress={() => setAddingPricing(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                                    <TouchableOpacity onPress={addPricing}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Add</ThemedText></TouchableOpacity>
                                </View>
                            </View>
                        )}
                        <ChipInput
                            label="Staff / Trainers"
                            items={formData.trainers}
                            onUpdate={(val: any) => updateField('trainers', val)}
                            placeholder="Add Trainer Name"
                            primaryColor={primaryColor}
                            borderColor={borderColor}
                            cardColor={cardColor}
                            textColor={textColor}
                            placeholderColor={placeholderColor}
                        />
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
            case 'facilities':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.title}>Facilities & Equipment</ThemedText>
                        <ThemedText style={styles.sectionHeader}>Amenities</ThemedText>
                        <View style={styles.chipContainer}>
                            {AMENITIES_LIST.map(item => (
                                <TouchableOpacity key={item} onPress={() => toggleSelection('amenities', item)} style={[styles.chip, { backgroundColor: formData.amenities.includes(item) ? primaryColor : 'transparent', borderColor: formData.amenities.includes(item) ? primaryColor : borderColor }]}>
                                    <ThemedText style={{ color: formData.amenities.includes(item) ? '#fff' : textColor }}>{item}</ThemedText>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <ThemedText style={styles.sectionHeader}>Equipment</ThemedText>
                        <View style={styles.chipContainer}>
                            {EQUIPMENT_LIST.map(item => (
                                <TouchableOpacity key={item} onPress={() => toggleSelection('equipment', item)} style={[styles.chip, { backgroundColor: formData.equipment.includes(item) ? primaryColor : 'transparent', borderColor: formData.equipment.includes(item) ? primaryColor : borderColor }]}>
                                    <ThemedText style={{ color: formData.equipment.includes(item) ? '#fff' : textColor }}>{item}</ThemedText>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                );
            case 'faq':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.title}>Access & FAQ</ThemedText>
                        <DynamicList
                            label="Frequently Asked Questions"
                            items={formData.faqs}
                            buttonText="Add FAQ"
                            onAdd={() => setAddingFaq(true)}
                            primaryColor={primaryColor}
                            borderColor={borderColor}
                            cardColor={cardColor}
                            secondaryText={secondaryText}
                            renderItem={(item: any, index: number) => (
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                                    <View style={{ flex: 1, paddingRight: 8 }}>
                                        <ThemedText style={{ fontWeight: 'bold' }}>Q: {item.question}</ThemedText>
                                        <ThemedText style={{ color: secondaryText, fontSize: 13 }}>A: {item.answer}</ThemedText>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <TouchableOpacity onPress={() => editFaq(index)}>
                                            <IconSymbol name="pencil" size={18} color={primaryColor} />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => removeFaq(index)}>
                                            <IconSymbol name="trash" size={18} color={secondaryText} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        />
                        {addingFaq && (
                            <View style={[styles.miniForm, { backgroundColor: cardColor, borderColor }]}>
                                <ThemedText style={{ fontWeight: 'bold', marginBottom: 12 }}>Add FAQ</ThemedText>
                                <TextInput style={[styles.input, { color: textColor, marginBottom: 8, borderColor }]} placeholder="Question" placeholderTextColor={placeholderColor} value={tempFaq.question} onChangeText={t => setTempFaq(prev => ({ ...prev, question: t }))} />
                                <TextInput style={[styles.input, { color: textColor, borderColor, minHeight: 60 }]} placeholder="Answer" placeholderTextColor={placeholderColor} multiline value={tempFaq.answer} onChangeText={t => setTempFaq(prev => ({ ...prev, answer: t }))} />
                                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                                    <TouchableOpacity onPress={() => setAddingFaq(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                                    <TouchableOpacity onPress={addFaq}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Add</ThemedText></TouchableOpacity>
                                </View>
                            </View>
                        )}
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
