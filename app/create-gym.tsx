import { GymProfileContent } from '@/components/gymProfile/gym-profile-content';
import { MainLayout } from '@/components/navigation/MainLayout';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Step =
    | 'identity'
    | 'visuals'
    | 'details'
    | 'offerings'
    | 'people'
    | 'additional';

const STEPS: Step[] = ['identity', 'visuals', 'details', 'offerings', 'people', 'additional'];
const STEP_TITLES = {
    identity: 'Core Identity',
    visuals: 'Visuals',
    details: 'Details & Facilities',
    offerings: 'Offerings',
    people: 'People & Events',
    additional: 'Policies & FAQs',
};

const AMENITIES_LIST = [
    'Sauna', 'Pool', 'WiFi', 'Parking', 'Showers', 'Lockers',
    'Smoothie Bar', 'Towel Service', 'Steam Room', 'Cold Plunge',
    'Physiotherapy', 'Childcare', '24/7 Access'
];

const EQUIPMENT_LIST = [
    'Squat Racks', 'Dumbbells', 'Treadmills', 'Bench Press',
    'Kettlebells', 'Rowing Machines', 'Ellipticals', 'Cable Machines',
    'Olympic Platforms', 'Boxing Ring', 'Turf Area', 'Free Weights'
];

export default function CreateGymScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const isLargeScreen = width >= 1024;

    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [isPreviewing, setIsPreviewing] = useState(false);

    // Theme Colors
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const placeholderColor = useThemeColor({}, 'tabIconDefault');
    const borderColor = useThemeColor({}, 'border');

    // Form State
    const [formData, setFormData] = useState({
        // Step 1: Identity
        name: '',
        location: '',
        contactPhone: '',
        contactEmail: '',
        website: '',
        instagram: '',
        facebook: '',
        about: '',
        tags: '',
        access: '',
        hours: '',

        // Step 2: Visuals
        logoUrl: '',
        headerUrl: '',
        gallery: [] as string[],

        // Step 3: Details
        amenities: [] as string[],
        equipment: [] as string[],

        // Step 4: Offerings
        pricing: [] as string[],
        classes: [] as string[],

        // Step 5: People
        trainers: [] as string[],
        events: [] as string[],

        // Step 6: Additional
        policies: '',
        faqs: [] as string[],
    });

    const currentStep = STEPS[currentStepIndex];
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const handleNext = () => {
        if (currentStepIndex < STEPS.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            // "Preview & Publish" clicked
            setIsPreviewing(true);
        }
    };

    const handleBack = () => {
        if (isPreviewing) {
            setIsPreviewing(false);
            return;
        }

        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        } else {
            router.back();
        }
    };

    const handleSubmit = () => {
        console.log("Submitting Form Data:", formData);
        Alert.alert("Success", "Gym Profile Published!", [
            { text: "OK", onPress: () => router.back() }
        ]);
    };

    const updateField = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const toggleSelection = (field: 'amenities' | 'equipment', item: string) => {
        setFormData(prev => {
            const current = prev[field];
            const exists = current.includes(item);
            if (exists) {
                return { ...prev, [field]: current.filter(i => i !== item) };
            } else {
                return { ...prev, [field]: [...current, item] };
            }
        });
    };

    // --- Components ---

    const ImageUploadPlaceholder = ({ label, value, onUpdate, isMultiLine = false }: { label: string, value: string, onUpdate: (val: string) => void, isMultiLine?: boolean }) => {
        const [isEditing, setIsEditing] = useState(!value);

        return (
            <View style={{ marginBottom: 16 }}>
                <ThemedText style={styles.inputLabel}>{label}</ThemedText>
                {isEditing ? (
                    <View>
                        <TextInput
                            style={[
                                styles.input,
                                isMultiLine && styles.textArea,
                                { color: textColor, borderColor, backgroundColor: cardColor }
                            ]}
                            placeholder={`Enter ${label} URL...`}
                            placeholderTextColor={placeholderColor}
                            value={value}
                            onChangeText={onUpdate}
                            multiline={isMultiLine}
                            numberOfLines={isMultiLine ? 3 : 1}
                            autoFocus
                            onBlur={() => value ? setIsEditing(false) : null}
                        />
                        {/* Helper to close if user taps away/done (optional, focusing on blur for now) */}
                    </View>
                ) : (
                    <TouchableOpacity onPress={() => setIsEditing(true)} style={[styles.uploadPlaceholder, { borderColor, borderStyle: 'dashed' }]}>
                        {value ? (
                            // Visual feedback that something is entered (could be image preview if valid URL)
                            <View style={styles.uploadPreview}>
                                <Ionicons name="checkmark-circle" size={24} color={primaryColor} />
                                <ThemedText style={{ marginLeft: 8 }}>Image URL Added</ThemedText>
                                <ThemedText style={{ fontSize: 10, color: '#666', marginLeft: 8 }} numberOfLines={1}>{value}</ThemedText>
                            </View>
                        ) : (
                            <>
                                <Ionicons name="cloud-upload-outline" size={32} color={placeholderColor} />
                                <ThemedText style={{ color: placeholderColor, marginTop: 8 }}>Tap to add Image URL</ThemedText>
                            </>
                        )}
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    const ChipSelector = ({
        items,
        selectedItems,
        onToggle
    }: {
        items: string[],
        selectedItems: string[],
        onToggle: (item: string) => void
    }) => {
        return (
            <View style={styles.chipContainer}>
                {items.map(item => {
                    const isSelected = selectedItems.includes(item);
                    return (
                        <TouchableOpacity
                            key={item}
                            onPress={() => onToggle(item)}
                            style={[
                                styles.chip,
                                {
                                    borderColor: isSelected ? primaryColor : borderColor,
                                    backgroundColor: isSelected ? primaryColor : 'transparent'
                                }
                            ]}
                        >
                            <ThemedText style={{ color: isSelected ? '#FFFFFF' : textColor }}>
                                {item}
                            </ThemedText>
                        </TouchableOpacity>
                    );
                })}
            </View>
        );
    };

    // --- Data Mapper for Preview ---
    const getPreviewData = () => {
        return {
            name: formData.name || 'Your Gym Name',
            location: formData.location || 'Location',
            about: formData.about || 'Gym description will appear here...',
            rating: 5.0,
            access: formData.hours || '24/7',
            followers: '0',
            classesCount: Array.isArray(formData.classes) ? formData.classes.length : 0,

            logoUrl: formData.logoUrl || 'https://via.placeholder.com/150',
            headerUrl: formData.headerUrl || 'https://via.placeholder.com/1000x400',
            gallery: Array.isArray(formData.gallery) && formData.gallery.length > 0 ? formData.gallery : [],

            pricing: (formData.pricing || []).map((p, i) => {
                const parts = p.split('-').map(s => s.trim());
                return {
                    id: i,
                    title: parts[0] || 'Plan Title',
                    price: parts[1] ? parts[1].split('/')[0].trim() : '$0',
                    period: parts[1] && parts[1].includes('/') ? parts[1].split('/')[1].trim() : 'month'
                };
            }),

            classes: (formData.classes || []).map((c, i) => {
                const parts = c.split('-').map(s => s.trim());
                return {
                    id: i,
                    time: parts[0] ? parts[0].split(' ')[0] : '00:00',
                    ampm: parts[0] && parts[0].includes('PM') ? 'PM' : 'AM',
                    title: parts[1] || 'Class Name',
                    instructor: 'Staff',
                    duration: '60 min'
                };
            }),

            amenities: (formData.amenities || []).map((a, i) => ({ id: i, name: a, icon: 'star' })),
            equipment: (formData.equipment || []).map((e, i) => ({ id: i, name: e, count: 'x1' })),

            trainers: (formData.trainers || []).map((t, i) => ({ id: i, name: t, avatar: 'https://i.pravatar.cc/150', specialty: 'Trainer' })),

            events: (formData.events || []).map((e, i) => ({ id: i, title: e, date: 'Upcoming', imageUrl: 'https://via.placeholder.com/600x400' })),

            reviews: [],
            faqs: (formData.faqs || []).map((f, i) => {
                const parts = f.split('?');
                return { id: i, question: parts[0] + '?', answer: parts[1] || '' };
            })
        };
    };

    // Render Form Steps
    const renderStepContent = () => {
        switch (currentStep) {
            case 'identity':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.inputLabel}>Gym Name</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="e.g. Iron Peak Fitness"
                            placeholderTextColor={placeholderColor}
                            value={formData.name}
                            onChangeText={t => updateField('name', t)}
                        />

                        <ThemedText style={styles.inputLabel}>Location</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="e.g. Downtown Los Angeles, CA"
                            placeholderTextColor={placeholderColor}
                            value={formData.location}
                            onChangeText={t => updateField('location', t)}
                        />

                        <ThemedText style={styles.inputLabel}>Bio / About</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Tell us about your gym..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={4}
                            value={formData.about}
                            onChangeText={t => updateField('about', t)}
                        />

                        <ThemedText style={styles.sectionHeader}>Contact Info</ThemedText>

                        <View style={styles.rowInputs}>
                            <View style={styles.halfInput}>
                                <ThemedText style={styles.inputLabel}>Phone</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                    placeholder="(555) 123-4567"
                                    placeholderTextColor={placeholderColor}
                                    keyboardType="phone-pad"
                                    value={formData.contactPhone}
                                    onChangeText={t => updateField('contactPhone', t)}
                                />
                            </View>
                            <View style={styles.halfInput}>
                                <ThemedText style={styles.inputLabel}>Email</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                    placeholder="contact@gym.com"
                                    placeholderTextColor={placeholderColor}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    value={formData.contactEmail}
                                    onChangeText={t => updateField('contactEmail', t)}
                                />
                            </View>
                        </View>

                        <ThemedText style={styles.inputLabel}>Website</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="https://..."
                            placeholderTextColor={placeholderColor}
                            autoCapitalize="none"
                            value={formData.website}
                            onChangeText={t => updateField('website', t)}
                        />

                        <ThemedText style={styles.sectionHeader}>Socials</ThemedText>
                        <ThemedText style={styles.inputLabel}>Instagram</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="@username"
                            placeholderTextColor={placeholderColor}
                            autoCapitalize="none"
                            value={formData.instagram}
                            onChangeText={t => updateField('instagram', t)}
                        />
                        <ThemedText style={styles.inputLabel}>Facebook</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Page URL"
                            placeholderTextColor={placeholderColor}
                            autoCapitalize="none"
                            value={formData.facebook}
                            onChangeText={t => updateField('facebook', t)}
                        />


                        <ThemedText style={styles.sectionHeader}>Details</ThemedText>
                        <ThemedText style={styles.inputLabel}>Tags (comma separated)</ThemedText>
                        <TextInput
                            style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="CrossFit, Yoga, 24/7..."
                            placeholderTextColor={placeholderColor}
                            value={formData.tags}
                            onChangeText={t => updateField('tags', t)}
                        />
                        <ThemedText style={styles.inputLabel}>Access / Operating Hours</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Mon-Fri: 6am - 10pm..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            value={formData.hours}
                            onChangeText={t => updateField('hours', t)}
                        />
                    </View>
                );

            case 'visuals':
                return (
                    <View style={styles.formSection}>
                        <ImageUploadPlaceholder
                            label="Logo URL"
                            value={formData.logoUrl}
                            onUpdate={(t) => updateField('logoUrl', t)}
                        />

                        <ImageUploadPlaceholder
                            label="Header Image URL"
                            value={formData.headerUrl}
                            onUpdate={(t) => updateField('headerUrl', t)}
                        />

                        {/* 
                         Gallery is a bit more complex (list of URLs). 
                         For now, keeping simulating via text list or simple placeholder for 'Add Images' 
                        */}
                        <ThemedText style={styles.inputLabel}>Gallery Images (comma separated URLs)</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="https://..., https://..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={3}
                            value={Array.isArray(formData.gallery) ? formData.gallery.join(', ') : formData.gallery}
                            onChangeText={t => updateField('gallery', t.split(',').map(s => s.trim()))}
                        />
                    </View>
                );

            case 'details':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.sectionHeader}>Amenities</ThemedText>
                        <ThemedText style={styles.subtext}>Select available amenities</ThemedText>
                        <ChipSelector
                            items={AMENITIES_LIST}
                            selectedItems={formData.amenities}
                            onToggle={(item) => toggleSelection('amenities', item)}
                        />

                        <ThemedText style={styles.sectionHeader}>Equipment</ThemedText>
                        <ThemedText style={styles.subtext}>Select key equipment</ThemedText>
                        <ChipSelector
                            items={EQUIPMENT_LIST}
                            selectedItems={formData.equipment}
                            onToggle={(item) => toggleSelection('equipment', item)}
                        />
                    </View>
                );

            case 'offerings':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.sectionHeader}>Membership Pricing</ThemedText>
                        <ThemedText style={styles.subtext}>Enter plans (Format: Name - Price / Period)</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Day Pass - $15 / day&#10;Monthly - $99 / month"
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={4}
                            value={Array.isArray(formData.pricing) ? formData.pricing.join('\n') : formData.pricing}
                            onChangeText={t => updateField('pricing', t.split('\n'))}
                        />

                        <ThemedText style={styles.sectionHeader}>Classes</ThemedText>
                        <ThemedText style={styles.subtext}>Enter schedule (Format: Time - Class Name)</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="08:00 AM - Yoga Flow&#10;05:30 PM - CrossFit"
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={4}
                            value={Array.isArray(formData.classes) ? formData.classes.join('\n') : formData.classes}
                            onChangeText={t => updateField('classes', t.split('\n'))}
                        />
                    </View>
                );

            case 'people':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.sectionHeader}>Trainers</ThemedText>
                        <ThemedText style={styles.subtext}>Enter trainer names (comma separated)</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Sarah J, Marcus V, Elena R..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={3}
                            value={Array.isArray(formData.trainers) ? formData.trainers.join(', ') : formData.trainers}
                            onChangeText={t => updateField('trainers', t.split(',').map(s => s.trim()))}
                        />

                        <ThemedText style={styles.sectionHeader}>Upcoming Events</ThemedText>
                        <ThemedText style={styles.subtext}>List event titles or details</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Olympic Lifting Workshop - Oct 12..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={3}
                            value={Array.isArray(formData.events) ? formData.events.join('\n') : formData.events}
                            onChangeText={t => updateField('events', t.split('\n'))}
                        />
                    </View>
                );

            case 'additional':
                return (
                    <View style={styles.formSection}>
                        <ThemedText style={styles.sectionHeader}>Gym Policies</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Cancellation policy, Drop-in rules, Age restrictions..."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={4}
                            value={formData.policies}
                            onChangeText={t => updateField('policies', t)}
                        />

                        <ThemedText style={styles.sectionHeader}>FAQs</ThemedText>
                        <ThemedText style={styles.subtext}>Format: Question? Answer</ThemedText>
                        <TextInput
                            style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                            placeholder="Is parking free? Yes.&#10;Do you have towels? Yes."
                            placeholderTextColor={placeholderColor}
                            multiline
                            numberOfLines={6}
                            value={Array.isArray(formData.faqs) ? formData.faqs.join('\n') : formData.faqs}
                            onChangeText={t => updateField('faqs', t.split('\n'))}
                        />
                    </View>
                );

            default:
                return (
                    <View style={styles.placeholderContainer}>
                        <ThemedText>Step: {STEP_TITLES[currentStep]}</ThemedText>
                        <ThemedText style={{ color: '#666', marginTop: 8 }}>Coming soon in next update...</ThemedText>
                    </View>
                );
        }
    };

    if (isPreviewing) {
        return (
            <MainLayout hideHeaderOnMobile>
                <ThemedView style={[styles.container]}>
                    {/* Preview Header */}
                    <View style={[styles.header, { borderBottomColor: borderColor }]}>
                        <TouchableOpacity onPress={() => setIsPreviewing(false)} style={styles.backButton}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="chevron-back" size={24} color={textColor} />
                                <ThemedText>Edit</ThemedText>
                            </View>
                        </TouchableOpacity>
                        <ThemedText type="subtitle">Preview Profile</ThemedText>
                        <TouchableOpacity onPress={handleSubmit}>
                            <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Publish</ThemedText>
                        </TouchableOpacity>
                    </View>

                    {/* Full Screen Live Preview */}
                    <View style={{ flex: 1 }}>
                        <GymProfileContent data={getPreviewData()} />
                    </View>
                </ThemedView>
            </MainLayout>
        );
    }

    return (
        <MainLayout hideHeaderOnMobile>
            <ThemedView style={[styles.container]}>
                {/* Header */}
                <View style={[styles.header, { borderBottomColor: borderColor }]}>
                    <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                        <Ionicons name="chevron-back" size={24} color={textColor} />
                    </TouchableOpacity>

                    <ThemedText type="subtitle">Create Gym Profile</ThemedText>

                    <View style={{ width: 24 }} />
                </View>

                <View style={styles.mainContainer}>
                    {/* Single Form View (No Split) */}
                    <View style={[styles.formContainer, { borderColor }]}>
                        {/* Progress Bar */}
                        <View style={styles.progressContainer}>
                            {STEPS.map((step, index) => (
                                <View key={step} style={styles.progressStep}>
                                    <View style={[
                                        styles.progressBar,
                                        {
                                            backgroundColor: index <= currentStepIndex ? primaryColor : borderColor,
                                            height: index === currentStepIndex ? 4 : 2
                                        }
                                    ]} />
                                </View>
                            ))}
                        </View>
                        <View style={styles.stepTitleContainer}>
                            <ThemedText style={[styles.stepTitle, { color: primaryColor }]}>{STEP_TITLES[currentStep]}</ThemedText>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            style={styles.content}
                            contentContainerStyle={styles.scrollContent}
                        >
                            {renderStepContent()}
                        </ScrollView>

                        {/* Footer */}
                        <View style={[styles.footer, { borderTopColor: borderColor, backgroundColor: cardColor }]}>
                            <TouchableOpacity onPress={handleBack} style={styles.footerButton}>
                                <ThemedText>Back</ThemedText>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={handleNext}
                                style={[styles.footerButton, styles.nextButton, { backgroundColor: primaryColor }]}
                            >
                                <ThemedText style={styles.nextButtonText}>
                                    {isLastStep ? 'Preview & Publish' : 'Next'}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </ThemedView>
        </MainLayout >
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
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    backButton: {
        padding: 4,
    },

    mainContainer: {
        flex: 1,
    },
    mainContainerLarge: {
        alignItems: 'center',
    },
    formContainer: {
        flex: 1,
    },
    formContainerLarge: {
        width: '100%',
        maxWidth: 600,
    },

    // New Components Styles
    uploadPlaceholder: {
        borderWidth: 2,
        borderRadius: 12,
        height: 120,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(150, 150, 150, 0.1)',
        marginTop: 8,
    },
    uploadPreview: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 255, 0, 0.1)',
        padding: 12,
        borderRadius: 8,
    },
    chipContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        borderWidth: 1,
    },


    progressContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        marginTop: 16,
        gap: 4,
    },
    progressStep: {
        flex: 1,
    },
    progressBar: {
        borderRadius: 2,
    },
    stepTitleContainer: {
        paddingHorizontal: 16,
        marginTop: 12,
        marginBottom: 8,
    },
    stepTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
        // @ts-ignore
        scrollbarWidth: 'none',
        // @ts-ignore
        msOverflowStyle: 'none',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        paddingBottom: 32,
        borderTopWidth: 1,
    },
    footerButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    nextButton: {
        minWidth: 100,
    },
    nextButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },

    // Form Styles
    formSection: {
        gap: 16,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: -8,
        marginLeft: 4,
    },
    subtext: {
        fontSize: 12,
        color: '#666',
        marginTop: -12,
        marginBottom: 4,
        marginLeft: 4,
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 16,
        marginBottom: 4,
    },
    input: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        fontSize: 16,
    },
    textArea: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    rowInputs: {
        flexDirection: 'row',
        gap: 12,
    },
    halfInput: {
        flex: 1,
        gap: 16,
    },
    placeholderContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
    }
});
