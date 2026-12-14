import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ProfileService } from '@/services/profile.service';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    BackHandler,
    Image,
    KeyboardAvoidingView,
    LayoutAnimation,
    Modal,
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

const CURRENCIES = ['$', '₹', '€', '£', 'A$', 'C$'] as const;
const PERIODS = [
    { label: 'Month', value: 'month' },
    { label: 'Day Pass', value: 'day' },
    { label: 'Year', value: 'year' },
    { label: 'Session', value: 'session' },
    { label: 'Week', value: 'week' },
];

const PRESET_PLANS = [
    { name: 'Day Pass', price: '15', period: 'day', currency: '$', features: ['Single-day full facility access', 'Locker room & showers'] },
    { name: 'Monthly All-Access', price: '49', period: 'month', currency: '$', features: ['Unlimited gym access', 'Cardio & strength areas', 'Locker & shower access'] },
    { name: 'Annual VIP', price: '499', period: 'year', currency: '$', features: ['24/7 unlimited access', '1 Free personal training consult', 'Locker & sauna access'] },
];

const PRESET_ROLES = ['Coach', 'Head Coach', 'Trainer', 'Personal Trainer', 'Physio', 'Nutritionist', 'Manager', 'Owner'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const trainerName = (t: any) => (typeof t === 'string' ? t : t.name || 'Trainer');
const trainerAvatar = (t: any) => (typeof t === 'string' ? undefined : t.avatar || t.avatar_url);
const trainerUserId = (t: any) => (typeof t === 'string' ? undefined : t.userId || t.id);
const trainerRole = (t: any) => (typeof t === 'string' ? 'Coach' : t.role || t.specialty || 'Coach');

const SUGGESTED_FAQS = [
    { question: 'Do you offer day passes or trial sessions?', answer: 'Yes, single-day visitor passes and trial access are available at the front desk or via the app.' },
    { question: 'What are your peak and off-peak hours?', answer: 'Peak hours are 6:00 AM – 9:00 AM and 5:00 PM – 8:00 PM on weekdays. Off-peak is mid-day and weekends.' },
    { question: 'Are lockers and showers available?', answer: 'Yes, full clean locker rooms with hot showers, storage lockers, and amenities are free for members.' },
];

export function CreateGymPage() {
    const insets = useSafeAreaInsets();
    const {
        currentStepIndex,
        formData,
        errors,
        currentStep,
        handleNext,
        handleBack,
        handleSubmit,
        updateField,
        toggleSelection,
        isLoading,
        addPlan,
        removePlan,
        updatePlan,
        addTrainer,
        removeTrainer,
        addFaq,
        removeFaq,
        updateFaq,
    } = useCreateGymPage();

    // Plan Modal State
    const [showPlanModal, setShowPlanModal] = useState(false);
    const [editingPlanIndex, setEditingPlanIndex] = useState<number | null>(null);
    const [planForm, setPlanForm] = useState({
        name: '',
        price: '',
        currency: '$',
        period: 'month',
        featuresText: '',
    });

    // Trainer Modal State (matching people-tab.tsx)
    const [showTrainerModal, setShowTrainerModal] = useState(false);
    const [trainerInput, setTrainerInput] = useState('');
    const [roleInput, setRoleInput] = useState('Head Coach');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    // FAQ Modal State
    const [showFaqModal, setShowFaqModal] = useState(false);
    const [editingFaqIndex, setEditingFaqIndex] = useState<number | null>(null);
    const [faqForm, setFaqForm] = useState({
        question: '',
        answer: '',
    });

    // Accordion state for FAQs in Step 3
    const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(null);

    const hasSearchQuery = trainerInput.trim().length >= 2;
    const [hadSearchQuery, setHadSearchQuery] = useState(hasSearchQuery);
    if (hadSearchQuery !== hasSearchQuery) {
        setHadSearchQuery(hasSearchQuery);
        if (!hasSearchQuery) {
            setSearchResults([]);
            setIsSearching(false);
        }
    }

    // Live search GYMSOCIAL profiles when typing
    useEffect(() => {
        const query = trainerInput.trim();
        if (!hasSearchQuery) return;
        let active = true;

        const timer = setTimeout(async () => {
            setIsSearching(true);
            const { data } = await ProfileService.searchUsers(query, undefined, 5);
            if (active) setSearchResults(data || []);
            if (active) setIsSearching(false);
        }, 250);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [hasSearchQuery, trainerInput]);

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
            if (currentStepIndex > 0) {
                handleBack();
                return true;
            }
            return false;
        };
        const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
        return () => subscription.remove();
    }, [currentStepIndex, handleBack]);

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

    const openNewPlan = () => {
        setEditingPlanIndex(null);
        setPlanForm({ name: '', price: '', currency: '$', period: 'month', featuresText: '' });
        setShowPlanModal(true);
    };

    const openEditPlan = (index: number) => {
        const p = formData.pricing[index] as any;
        const rawPrice = String(p.price || '');
        const currency = p.currency || rawPrice.match(/^[^\d\s]+/)?.[0] || '$';
        const numeric = rawPrice.replace(/^[^\d.]+/, '');
        const features = Array.isArray(p.features) ? p.features.join('\n') : '';
        setEditingPlanIndex(index);
        setPlanForm({
            name: p.name || p.title || '',
            price: numeric,
            currency,
            period: p.period || 'month',
            featuresText: features,
        });
        setShowPlanModal(true);
    };

    const handleSavePlan = () => {
        if (!planForm.name.trim() || !planForm.price.trim()) return;
        const features = planForm.featuresText
            .split(/\r?\n/)
            .map(s => s.trim())
            .filter(Boolean);
        const planObj = {
            name: planForm.name.trim(),
            price: planForm.price.trim(),
            currency: planForm.currency,
            period: planForm.period,
            features: features.length > 0 ? features : ['Full facility & equipment access', 'Locker room & shower amenities'],
        };
        if (editingPlanIndex !== null) {
            updatePlan(editingPlanIndex, planObj);
        } else {
            addPlan(planObj);
        }
        setShowPlanModal(false);
    };

    const handleAddPresetPlan = (preset: typeof PRESET_PLANS[0]) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        addPlan({
            name: preset.name,
            price: preset.price,
            period: preset.period,
            currency: preset.currency,
            features: preset.features,
        });
    };

    const addRegisteredUserCoach = (user: any) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
        const coachObj = {
            id: `trainer-${user.id}`,
            userId: user.id,
            name: user.full_name || user.username || 'Trainer',
            role: roleInput.trim() || 'Coach',
            avatar: user.avatar_url,
            username: user.username,
        };
        const currentTrainers = formData.trainers || [];
        const filtered = currentTrainers.filter((t: any) => trainerUserId(t) !== user.id && t.id !== coachObj.id);
        updateField('trainers', [...filtered, coachObj]);
        setTrainerInput('');
        setSearchResults([]);
    };

    const addCustomTrainer = () => {
        const name = trainerInput.trim();
        if (!name) return;
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        const customObj = {
            id: `custom-trainer-${Date.now()}`,
            name,
            role: roleInput.trim() || 'Coach',
            avatar: undefined,
        };
        addTrainer(customObj);
        setTrainerInput('');
        setSearchResults([]);
    };

    const openNewFaq = () => {
        setEditingFaqIndex(null);
        setFaqForm({ question: '', answer: '' });
        setShowFaqModal(true);
    };

    const openEditFaq = (index: number) => {
        const f = formData.faqs[index];
        setEditingFaqIndex(index);
        setFaqForm({ question: f.question, answer: f.answer });
        setShowFaqModal(true);
    };

    const handleSaveFaq = () => {
        if (!faqForm.question.trim() || !faqForm.answer.trim()) return;
        if (editingFaqIndex !== null) {
            updateFaq(editingFaqIndex, { question: faqForm.question.trim(), answer: faqForm.answer.trim() });
        } else {
            addFaq({ question: faqForm.question.trim(), answer: faqForm.answer.trim() });
        }
        setShowFaqModal(false);
    };

    const handleAddSuggestedFaq = (faq: { question: string; answer: string }) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
        }
        addFaq(faq);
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

            case 'details':
                return (
                    <View style={styles.formSection}>


                        {/* SECTION 1: MEMBERSHIP PLANS */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeaderRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>

                                    <View>

                                        <ThemedText style={styles.groupTitle}>
                                            Membership & Passes ({formData.pricing?.length || 0})
                                        </ThemedText>
                                        <ThemedText style={styles.groupSubtitle}>Day passes, memberships, or class packs</ThemedText>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    onPress={openNewPlan}
                                    style={[styles.addPillButton, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                                >
                                    <IconSymbol name="plus" size={13} color={primaryColor} />
                                    <ThemedText style={[styles.addPillButtonText, { color: primaryColor }]}>
                                        Add Plan
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>

                            {/* Quick Presets */}
                            <ThemedText style={styles.presetLabel}>Quick Presets (Tap to Add):</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetScroll}>
                                {PRESET_PLANS.map((preset, idx) => (
                                    <TouchableOpacity
                                        key={idx}
                                        onPress={() => handleAddPresetPlan(preset)}
                                        style={[styles.presetChip, { borderColor, backgroundColor: 'rgba(255,255,255,0.03)' }]}
                                    >
                                        <IconSymbol name="plus.circle.fill" size={12} color={primaryColor} />
                                        <ThemedText style={styles.presetChipText}>
                                            {preset.name} ({preset.currency}{preset.price})
                                        </ThemedText>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            {/* Plans List */}
                            {formData.pricing && formData.pricing.length > 0 ? (
                                <View style={{ gap: 10, marginTop: 4 }}>
                                    {formData.pricing.map((p: any, idx: number) => {
                                        const rawPrice = String(p.price || '0');
                                        const currency = p.currency || rawPrice.match(/^[^\d\s]+/)?.[0] || '$';
                                        const numeric = rawPrice.replace(/^[^\d.]+/, '');
                                        const period = p.period || 'month';
                                        const features = Array.isArray(p.features) && p.features.length > 0 ? p.features : [];

                                        return (
                                            <View
                                                key={idx}
                                                style={[
                                                    styles.planCardItem,
                                                    { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: idx === 0 ? primaryColor : borderColor }
                                                ]}
                                            >
                                                <View style={styles.planCardTop}>
                                                    <View style={{ flex: 1 }}>
                                                        <ThemedText style={styles.planItemTitle}>{p.name || p.title}</ThemedText>
                                                        <View style={styles.priceRow}>
                                                            <ThemedText style={[styles.planItemPrice, { color: primaryColor }]}>
                                                                {currency}{numeric}
                                                            </ThemedText>
                                                            <ThemedText style={[styles.planItemPeriod, { color: secondaryText }]}>
                                                                {`/ ${period}`}
                                                            </ThemedText>
                                                        </View>
                                                    </View>
                                                    <View style={styles.actionButtonsRow}>
                                                        <TouchableOpacity
                                                            onPress={() => openEditPlan(idx)}
                                                            style={[styles.miniActionBtn, { borderColor }]}
                                                        >
                                                            <IconSymbol name="pencil" size={13} color={primaryColor} />
                                                        </TouchableOpacity>
                                                        <TouchableOpacity
                                                            onPress={() => removePlan(idx)}
                                                            style={[styles.miniActionBtn, { borderColor }]}
                                                        >
                                                            <IconSymbol name="trash" size={13} color="#FF453A" />
                                                        </TouchableOpacity>
                                                    </View>
                                                </View>

                                                {features.length > 0 && (
                                                    <View style={styles.featuresPreviewList}>
                                                        {features.slice(0, 3).map((f: string, fIdx: number) => (
                                                            <View key={fIdx} style={styles.featureBullet}>
                                                                <IconSymbol name="checkmark.circle.fill" size={12} color={primaryColor} />
                                                                <ThemedText style={[styles.featureBulletText, { color: secondaryText }]} numberOfLines={1}>
                                                                    {f}
                                                                </ThemedText>
                                                            </View>
                                                        ))}
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </View>
                            ) : (
                                <ThemedText style={[styles.emptyPromptText, { color: secondaryText }]}>
                                    No plans added yet. Tap a quick preset above or tap &quot;+ Add Plan&quot;.
                                </ThemedText>
                            )}
                        </View>

                        {/* SECTION 2: COACHES & STAFF */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeaderRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                                    <View>
                                        <ThemedText style={styles.groupTitle}>
                                            Coaches & Staff ({formData.trainers?.length || 0})
                                        </ThemedText>
                                        <ThemedText style={styles.groupSubtitle}>Highlight your team & certified coaches</ThemedText>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setShowTrainerModal(true)}
                                    style={[styles.addPillButton, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                                >
                                    <IconSymbol name="pencil" size={12} color={primaryColor} />
                                    <ThemedText style={[styles.addPillButtonText, { color: primaryColor }]}>
                                        Manage
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>

                            {formData.trainers && formData.trainers.length > 0 ? (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.trainersGrid}
                                >
                                    {formData.trainers.map((t: any, idx: number) => {
                                        const name = trainerName(t);
                                        const role = trainerRole(t);
                                        const avatar = trainerAvatar(t);
                                        const uid = trainerUserId(t);
                                        const isLinked = !!uid && typeof uid === 'string' && UUID_REGEX.test(uid);

                                        return (
                                            <View key={t.id || uid || `${name}-${idx}`} style={[styles.trainerCard, { borderColor, backgroundColor: 'rgba(255,255,255,0.02)' }]}>
                                                <TouchableOpacity
                                                    style={styles.trainerRemoveBtn}
                                                    onPress={() => removeTrainer(idx)}
                                                >
                                                    <IconSymbol name="xmark" size={10} color="#FFF" />
                                                </TouchableOpacity>
                                                <Avatar name={name} uri={avatar} size={48} isVerified={isLinked} />
                                                <ThemedText numberOfLines={1} style={styles.trainerCardName}>
                                                    {name}
                                                </ThemedText>
                                                <View style={[styles.roleBadge, { backgroundColor: 'rgba(255,94,58,0.12)' }]}>
                                                    <ThemedText numberOfLines={1} style={[styles.roleBadgeText, { color: primaryColor }]}>
                                                        {role}
                                                    </ThemedText>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            ) : (
                                <ThemedText style={[styles.emptyPromptText, { color: secondaryText }]}>
                                    No coaches added yet. Tap &quot;+ Add Coach&quot; to feature your trainers.
                                </ThemedText>
                            )}
                        </View>

                        {/* SECTION 3: FAQS */}
                        <View style={[styles.cardGroup, { backgroundColor: cardColor, borderColor }]}>
                            <View style={styles.groupHeaderRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>

                                    <View>
                                        <ThemedText style={styles.groupTitle}>
                                            Frequently Asked Questions ({formData.faqs?.length || 0})
                                        </ThemedText>
                                        <ThemedText style={styles.groupSubtitle}>Answers to common questions from visitors</ThemedText>
                                    </View>
                                </View>
                                <TouchableOpacity
                                    onPress={openNewFaq}
                                    style={[styles.addPillButton, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                                >
                                    <IconSymbol name="plus" size={13} color={primaryColor} />
                                    <ThemedText style={[styles.addPillButtonText, { color: primaryColor }]}>
                                        Add FAQ
                                    </ThemedText>
                                </TouchableOpacity>
                            </View>

                            {/* Suggested FAQs */}
                            <ThemedText style={styles.presetLabel}>Suggested Questions (Tap to Add):</ThemedText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetScroll}>
                                {SUGGESTED_FAQS.map((sf, idx) => (
                                    <TouchableOpacity
                                        key={idx}
                                        onPress={() => handleAddSuggestedFaq(sf)}
                                        style={[styles.presetChip, { borderColor, backgroundColor: 'rgba(255,255,255,0.03)' }]}
                                    >
                                        <IconSymbol name="plus.circle.fill" size={12} color={primaryColor} />
                                        <ThemedText style={styles.presetChipText} numberOfLines={1}>
                                            {sf.question}
                                        </ThemedText>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            {/* FAQs List */}
                            {formData.faqs && formData.faqs.length > 0 ? (
                                <View style={{ gap: 8, marginTop: 4 }}>
                                    {formData.faqs.map((f: any, idx: number) => {
                                        const isExpanded = expandedFaqIndex === idx;
                                        return (
                                            <View
                                                key={idx}
                                                style={[
                                                    styles.faqItemCard,
                                                    { backgroundColor: 'rgba(255,255,255,0.03)', borderColor }
                                                ]}
                                            >
                                                <Pressable
                                                    onPress={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                                                    style={styles.faqHeaderRow}
                                                >
                                                    <ThemedText style={styles.faqQuestionText}>
                                                        {f.question}
                                                    </ThemedText>
                                                    <IconSymbol
                                                        name={isExpanded ? 'chevron.up' : 'chevron.down'}
                                                        size={14}
                                                        color={secondaryText}
                                                    />
                                                </Pressable>
                                                {isExpanded && (
                                                    <View style={styles.faqExpandedBody}>
                                                        <ThemedText style={[styles.faqAnswerText, { color: secondaryText }]}>
                                                            {f.answer}
                                                        </ThemedText>
                                                        <View style={styles.actionButtonsRow}>
                                                            <TouchableOpacity
                                                                onPress={() => openEditFaq(idx)}
                                                                style={[styles.miniActionBtn, { borderColor }]}
                                                            >
                                                                <IconSymbol name="pencil" size={13} color={primaryColor} />
                                                            </TouchableOpacity>
                                                            <TouchableOpacity
                                                                onPress={() => removeFaq(idx)}
                                                                style={[styles.miniActionBtn, { borderColor }]}
                                                            >
                                                                <IconSymbol name="trash" size={13} color="#FF453A" />
                                                            </TouchableOpacity>
                                                        </View>
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                                </View>
                            ) : (
                                <ThemedText style={[styles.emptyPromptText, { color: secondaryText }]}>
                                    No FAQs added yet. Tap a suggested question or tap &quot;+ Add FAQ&quot;.
                                </ThemedText>
                            )}
                        </View>
                    </View>
                );

            default:
                return null;
        }
    };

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
                        {currentStep === 'details' ? (
                            <TouchableOpacity onPress={handleSubmit} style={styles.skipHeaderBtn} disabled={isLoading}>
                                <ThemedText style={[styles.skipHeaderText, { color: primaryColor }]}>Skip & Publish</ThemedText>
                            </TouchableOpacity>
                        ) : (
                            <View style={{ width: 32 }} />
                        )}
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
                        {currentStep === 'details' ? (
                            <View style={styles.footerRow}>
                                <TouchableOpacity
                                    style={[styles.skipFooterBtn, { borderColor }]}
                                    activeOpacity={0.75}
                                    onPress={handleSubmit}
                                    disabled={isLoading}
                                >
                                    <ThemedText style={[styles.skipFooterBtnText, { color: textColor }]}>
                                        Skip for now
                                    </ThemedText>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.nextButton, { backgroundColor: primaryColor, flex: 1 }]}
                                    activeOpacity={0.88}
                                    onPress={handleSubmit}
                                    disabled={isLoading}
                                >
                                    {isLoading ? (
                                        <ActivityIndicator size="small" color={backgroundColor} />
                                    ) : (
                                        <>
                                            <ThemedText style={[styles.nextButtonText, { color: backgroundColor }]}>
                                                Publish Gym
                                            </ThemedText>
                                            <IconSymbol name="checkmark" size={16} color={backgroundColor} />
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity
                                style={[styles.nextButton, { backgroundColor: primaryColor }]}
                                activeOpacity={0.88}
                                onPress={handleNext}
                            >
                                <ThemedText style={[styles.nextButtonText, { color: backgroundColor }]}>
                                    Continue
                                </ThemedText>
                                <IconSymbol name="chevron.right" size={16} color={backgroundColor} />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* PLAN MODAL */}
                    <Modal visible={showPlanModal} transparent animationType="fade" onRequestClose={() => setShowPlanModal(false)}>
                        <Pressable style={styles.modalOverlay} onPress={() => setShowPlanModal(false)}>
                            <Pressable style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]} onPress={e => e.stopPropagation()}>
                                <View style={styles.modalHeaderRow}>
                                    <ThemedText style={styles.modalTitle}>
                                        {editingPlanIndex !== null ? 'Edit Subscription Plan' : 'Add Subscription Plan'}
                                    </ThemedText>
                                    <TouchableOpacity onPress={() => setShowPlanModal(false)}>
                                        <IconSymbol name="xmark" size={18} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>

                                <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
                                    <View style={styles.modalInputGroup}>
                                        <ThemedText style={styles.modalInputLabel}>Plan Name *</ThemedText>
                                        <TextInput
                                            style={[styles.modalInput, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                            placeholder="e.g. Day Pass, Monthly Unlimited"
                                            placeholderTextColor={placeholderColor}
                                            value={planForm.name}
                                            onChangeText={t => setPlanForm(prev => ({ ...prev, name: t }))}
                                        />
                                    </View>

                                    <View style={styles.modalInputGroup}>
                                        <ThemedText style={styles.modalInputLabel}>Currency & Price *</ThemedText>
                                        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                            <View style={styles.currencyChipsRow}>
                                                {CURRENCIES.map(curr => (
                                                    <TouchableOpacity
                                                        key={curr}
                                                        onPress={() => setPlanForm(prev => ({ ...prev, currency: curr }))}
                                                        style={[
                                                            styles.currencyChip,
                                                            {
                                                                backgroundColor: planForm.currency === curr ? primaryColor : 'rgba(255,255,255,0.04)',
                                                                borderColor: planForm.currency === curr ? primaryColor : borderColor,
                                                            }
                                                        ]}
                                                    >
                                                        <ThemedText
                                                            style={[
                                                                styles.currencyChipText,
                                                                { color: planForm.currency === curr ? backgroundColor : textColor, fontWeight: '700' }
                                                            ]}
                                                        >
                                                            {curr}
                                                        </ThemedText>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                            <TextInput
                                                style={[styles.modalInput, { color: textColor, borderColor, backgroundColor: cardColor, flex: 1 }]}
                                                placeholder="Price (e.g. 49)"
                                                placeholderTextColor={placeholderColor}
                                                keyboardType="numeric"
                                                value={planForm.price}
                                                onChangeText={t => setPlanForm(prev => ({ ...prev, price: t }))}
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.modalInputGroup}>
                                        <ThemedText style={styles.modalInputLabel}>Billing Period</ThemedText>
                                        <View style={styles.periodChipsRow}>
                                            {PERIODS.map(period => (
                                                <TouchableOpacity
                                                    key={period.value}
                                                    onPress={() => setPlanForm(prev => ({ ...prev, period: period.value }))}
                                                    style={[
                                                        styles.periodChip,
                                                        {
                                                            backgroundColor: planForm.period === period.value ? 'rgba(255,94,58,0.15)' : 'rgba(255,255,255,0.03)',
                                                            borderColor: planForm.period === period.value ? primaryColor : borderColor,
                                                        }
                                                    ]}
                                                >
                                                    <ThemedText
                                                        style={[
                                                            styles.periodChipText,
                                                            { color: planForm.period === period.value ? primaryColor : textColor, fontWeight: planForm.period === period.value ? '700' : '500' }
                                                        ]}
                                                    >
                                                        {period.label}
                                                    </ThemedText>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </View>

                                    <View style={styles.modalInputGroup}>
                                        <ThemedText style={styles.modalInputLabel}>Perks & Features (One per line)</ThemedText>
                                        <TextInput
                                            style={[styles.modalInput, styles.modalTextArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                            placeholder={`Full gym access\nLocker room & shower\nCardio & free weights`}
                                            placeholderTextColor={placeholderColor}
                                            multiline
                                            value={planForm.featuresText}
                                            onChangeText={t => setPlanForm(prev => ({ ...prev, featuresText: t }))}
                                        />
                                    </View>
                                </ScrollView>

                                <View style={styles.modalActionsRow}>
                                    <TouchableOpacity
                                        onPress={() => setShowPlanModal(false)}
                                        style={[styles.modalCancelBtn, { borderColor }]}
                                    >
                                        <ThemedText style={[styles.modalCancelBtnText, { color: textColor }]}>Cancel</ThemedText>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={handleSavePlan}
                                        style={[styles.modalSaveBtn, { backgroundColor: primaryColor }]}
                                    >
                                        <ThemedText style={[styles.modalSaveBtnText, { color: backgroundColor }]}>
                                            {editingPlanIndex !== null ? 'Save Changes' : 'Add Plan'}
                                        </ThemedText>
                                    </TouchableOpacity>
                                </View>
                            </Pressable>
                        </Pressable>
                    </Modal>

                    {/* TRAINER MODAL (matching people-tab.tsx) */}
                    <Modal visible={showTrainerModal} transparent animationType="fade" onRequestClose={() => setShowTrainerModal(false)}>
                        <Pressable style={styles.modalOverlay} onPress={() => setShowTrainerModal(false)}>
                            <Pressable style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]} onPress={e => e.stopPropagation()}>
                                <View style={styles.modalHeaderRow}>
                                    <ThemedText style={styles.modalTitle}>Manage Coaches & Staff</ThemedText>
                                    <TouchableOpacity onPress={() => setShowTrainerModal(false)}>
                                        <IconSymbol name="xmark" size={18} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>

                                {/* Role / Title Selector */}
                                <ThemedText style={styles.suggestLabel}>Staff Role / Title</ThemedText>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
                                    <View style={styles.roleChipRow}>
                                        {PRESET_ROLES.map(role => {
                                            const isSelected = roleInput.toLowerCase() === role.toLowerCase();
                                            return (
                                                <TouchableOpacity
                                                    key={role}
                                                    onPress={() => setRoleInput(role)}
                                                    style={[
                                                        styles.roleChip,
                                                        {
                                                            backgroundColor: isSelected ? primaryColor : 'rgba(255,255,255,0.04)',
                                                            borderColor: isSelected ? primaryColor : borderColor,
                                                        },
                                                    ]}
                                                >
                                                    <ThemedText
                                                        style={[
                                                            styles.roleChipText,
                                                            { color: isSelected ? backgroundColor : secondaryText },
                                                        ]}
                                                    >
                                                        {role}
                                                    </ThemedText>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                </ScrollView>

                                <View style={[styles.roleInputRow, { borderColor, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                    <TextInput
                                        style={[styles.roleCustomInput, { color: textColor }]}
                                        placeholder="Or type custom role (e.g. Boxing Coach)..."
                                        placeholderTextColor={placeholderColor}
                                        value={roleInput}
                                        onChangeText={setRoleInput}
                                    />
                                </View>

                                {/* Search or Type Name Input */}
                                <ThemedText style={[styles.suggestLabel, { marginTop: 8 }]}>Staff Name or Account</ThemedText>
                                <View style={[styles.addRow, { borderColor, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                    <TextInput
                                        style={[styles.addInput, { color: textColor }]}
                                        placeholder="Search by name, @username, or type custom..."
                                        placeholderTextColor={placeholderColor}
                                        value={trainerInput}
                                        onChangeText={setTrainerInput}
                                        onSubmitEditing={addCustomTrainer}
                                        blurOnSubmit={false}
                                    />
                                    {isSearching ? (
                                        <ActivityIndicator size="small" color={primaryColor} style={{ marginRight: 10 }} />
                                    ) : (
                                        <TouchableOpacity
                                            onPress={addCustomTrainer}
                                            style={[styles.addBtn, { backgroundColor: primaryColor }]}
                                        >
                                            <IconSymbol name="plus" size={16} color={backgroundColor} />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {/* Live GYMSOCIAL User Suggestions */}
                                {searchResults.length > 0 && (
                                    <View style={[styles.suggestionsBox, { borderColor, backgroundColor: cardColor }]}>
                                        <ThemedText style={styles.suggestBoxLabel}>LINK AS {roleInput.toUpperCase() || 'STAFF'}:</ThemedText>
                                        {searchResults.map((user, idx) => {
                                            const displayName = user.name || user.full_name || user.username || 'User';
                                            const displayUsername = user.username || (user.name ? user.name.toLowerCase().replace(/\s+/g, '') : '');
                                            const avatarUri = user.avatar || user.avatar_url;

                                            return (
                                                <TouchableOpacity
                                                    key={user.id}
                                                    style={[
                                                        styles.suggestionItem,
                                                        { borderBottomColor: borderColor },
                                                        idx === searchResults.length - 1 && { borderBottomWidth: 0 },
                                                    ]}
                                                    onPress={() => addRegisteredUserCoach(user)}
                                                    activeOpacity={0.7}
                                                >
                                                    <View style={styles.suggestionUserRow}>
                                                        <Avatar
                                                            name={displayName}
                                                            uri={avatarUri}
                                                            size={38}
                                                            isVerified={user.isVerified}
                                                        />
                                                        <View style={styles.suggestionUserInfo}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                                <ThemedText style={styles.suggestionUserName} numberOfLines={1}>
                                                                    {displayName}
                                                                </ThemedText>
                                                                {user.isVerified && (
                                                                    <IconSymbol name="checkmark.seal.fill" size={13} color={primaryColor} />
                                                                )}
                                                            </View>
                                                            {Boolean(displayUsername) && (
                                                                <ThemedText style={[styles.suggestionUserHandle, { color: secondaryText }]} numberOfLines={1}>
                                                                    @{displayUsername}
                                                                </ThemedText>
                                                            )}
                                                        </View>
                                                    </View>

                                                    <View style={[styles.linkBadge, { backgroundColor: 'rgba(255,94,58,0.12)', borderColor: 'rgba(255,94,58,0.35)', borderWidth: 1 }]}>
                                                        <ThemedText style={[styles.linkBadgeText, { color: primaryColor }]}>
                                                            + Link
                                                        </ThemedText>
                                                    </View>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                )}

                                {/* Current Staff List */}
                                <ThemedText style={styles.suggestLabel}>Current Staff ({formData.trainers?.length || 0})</ThemedText>
                                <ScrollView style={{ maxHeight: 160 }} showsVerticalScrollIndicator={false}>
                                    <View style={{ gap: 8 }}>
                                        {(formData.trainers || []).map((t: any, i: number) => {
                                            const name = trainerName(t);
                                            const avatar = trainerAvatar(t);
                                            const uid = trainerUserId(t);
                                            const role = trainerRole(t);
                                            const isLinked = !!uid && typeof uid === 'string' && UUID_REGEX.test(uid);

                                            return (
                                                <View
                                                    key={t.id || uid || `${name}-${i}`}
                                                    style={[
                                                        styles.staffListRow,
                                                        { backgroundColor: 'rgba(255,255,255,0.03)', borderColor },
                                                    ]}
                                                >
                                                    <View style={styles.staffListUserRow}>
                                                        <Avatar name={name} uri={avatar} size={36} isVerified={isLinked} />
                                                        <View style={styles.staffListInfo}>
                                                            <ThemedText style={styles.staffListName} numberOfLines={1}>
                                                                {name}
                                                            </ThemedText>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                                                                <View style={[styles.roleMiniBadge, { backgroundColor: 'rgba(255,94,58,0.12)' }]}>
                                                                    <ThemedText style={[styles.roleMiniBadgeText, { color: primaryColor }]}>
                                                                        {role}
                                                                    </ThemedText>
                                                                </View>
                                                                {isLinked ? (
                                                                    <ThemedText style={[styles.verifiedBadge, { color: primaryColor }]}>
                                                                        Verified Profile
                                                                    </ThemedText>
                                                                ) : (
                                                                    <ThemedText style={[styles.unlinkedBadge, { color: secondaryText }]}>
                                                                        Custom Name
                                                                    </ThemedText>
                                                                )}
                                                            </View>
                                                        </View>
                                                    </View>
                                                    <TouchableOpacity
                                                        onPress={() => removeTrainer(i)}
                                                        style={styles.removeStaffBtn}
                                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                                    >
                                                        <IconSymbol name="trash" size={14} color="#FF453A" />
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </ScrollView>

                                <TouchableOpacity
                                    onPress={() => setShowTrainerModal(false)}
                                    style={[styles.modalDoneButton, { backgroundColor: primaryColor }]}
                                >
                                    <ThemedText style={[styles.modalDoneButtonText, { color: backgroundColor }]}>
                                        Done
                                    </ThemedText>
                                </TouchableOpacity>
                            </Pressable>
                        </Pressable>
                    </Modal>

                    {/* FAQ MODAL */}
                    <Modal visible={showFaqModal} transparent animationType="fade" onRequestClose={() => setShowFaqModal(false)}>
                        <Pressable style={styles.modalOverlay} onPress={() => setShowFaqModal(false)}>
                            <Pressable style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]} onPress={e => e.stopPropagation()}>
                                <View style={styles.modalHeaderRow}>
                                    <ThemedText style={styles.modalTitle}>
                                        {editingFaqIndex !== null ? 'Edit Question' : 'Add FAQ Question'}
                                    </ThemedText>
                                    <TouchableOpacity onPress={() => setShowFaqModal(false)}>
                                        <IconSymbol name="xmark" size={18} color={secondaryText} />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.modalInputGroup}>
                                    <ThemedText style={styles.modalInputLabel}>Question *</ThemedText>
                                    <TextInput
                                        style={[styles.modalInput, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                        placeholder="e.g. Do you offer parking?"
                                        placeholderTextColor={placeholderColor}
                                        value={faqForm.question}
                                        onChangeText={t => setFaqForm(prev => ({ ...prev, question: t }))}
                                    />
                                </View>

                                <View style={styles.modalInputGroup}>
                                    <ThemedText style={styles.modalInputLabel}>Answer *</ThemedText>
                                    <TextInput
                                        style={[styles.modalInput, styles.modalTextArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                        placeholder="e.g. Yes, free parking is available in the rear lot for all members."
                                        placeholderTextColor={placeholderColor}
                                        multiline
                                        value={faqForm.answer}
                                        onChangeText={t => setFaqForm(prev => ({ ...prev, answer: t }))}
                                    />
                                </View>

                                <View style={styles.modalActionsRow}>
                                    <TouchableOpacity
                                        onPress={() => setShowFaqModal(false)}
                                        style={[styles.modalCancelBtn, { borderColor }]}
                                    >
                                        <ThemedText style={[styles.modalCancelBtnText, { color: textColor }]}>Cancel</ThemedText>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={handleSaveFaq}
                                        style={[styles.modalSaveBtn, { backgroundColor: primaryColor }]}
                                    >
                                        <ThemedText style={[styles.modalSaveBtnText, { color: backgroundColor }]}>
                                            {editingFaqIndex !== null ? 'Save Changes' : 'Add FAQ'}
                                        </ThemedText>
                                    </TouchableOpacity>
                                </View>
                            </Pressable>
                        </Pressable>
                    </Modal>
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
    skipHeaderBtn: {
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    skipHeaderText: {
        fontSize: 14,
        fontWeight: '700',
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    skipFooterBtn: {
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    skipFooterBtnText: {
        fontSize: 14,
        fontWeight: '700',
    },
    introNotice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        padding: 14,
        borderRadius: 14,
        borderWidth: 1,
    },
    introNoticeTitle: {
        fontSize: 14,
        fontWeight: '800',
        marginBottom: 2,
    },
    introNoticeSubtitle: {
        fontSize: 12,
        opacity: 0.7,
        lineHeight: 16,
    },
    groupHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    addPillButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
    },
    addPillButtonText: {
        fontSize: 12,
        fontWeight: '800',
    },
    presetLabel: {
        fontSize: 11,
        fontWeight: '700',
        opacity: 0.65,
        marginTop: 4,
        marginBottom: 4,
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },
    presetScroll: {
        gap: 8,
        paddingVertical: 4,
    },
    presetChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        borderWidth: 1,
    },
    presetChipText: {
        fontSize: 12,
        fontWeight: '600',
    },
    planCardItem: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 14,
        gap: 10,
    },
    planCardTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
    },
    planItemTitle: {
        fontSize: 15,
        fontWeight: '800',
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
        marginTop: 2,
    },
    planItemPrice: {
        fontSize: 18,
        fontWeight: '900',
    },
    planItemPeriod: {
        fontSize: 12,
        fontWeight: '600',
    },
    actionButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    miniActionBtn: {
        width: 30,
        height: 30,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.03)',
    },
    featuresPreviewList: {
        gap: 4,
        paddingTop: 4,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
    },
    featureBullet: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    featureBulletText: {
        fontSize: 12,
        flex: 1,
    },
    emptyPromptText: {
        fontSize: 12,
        lineHeight: 16,
        fontStyle: 'italic',
        marginTop: 4,
    },
    trainersGrid: {
        flexDirection: 'row',
        gap: 10,
        paddingVertical: 6,
    },
    trainerCard: {
        width: 120,
        borderRadius: 14,
        borderWidth: 1,
        padding: 12,
        alignItems: 'center',
        gap: 6,
        position: 'relative',
    },
    trainerRemoveBtn: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'rgba(0,0,0,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    trainerCardName: {
        fontSize: 13,
        fontWeight: '800',
        textAlign: 'center',
    },
    roleBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    roleBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    faqItemCard: {
        borderRadius: 12,
        borderWidth: 1,
        overflow: 'hidden',
    },
    faqHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 8,
    },
    faqQuestionText: {
        fontSize: 13,
        fontWeight: '700',
        flex: 1,
    },
    faqExpandedBody: {
        paddingHorizontal: 12,
        paddingBottom: 12,
        gap: 10,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.08)',
        paddingTop: 8,
    },
    faqAnswerText: {
        fontSize: 12,
        lineHeight: 18,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 20,
        borderWidth: 1,
        padding: 18,
        gap: 14,
    },
    modalHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    modalInputGroup: {
        gap: 6,
        marginBottom: 10,
    },
    modalInputLabel: {
        fontSize: 12,
        fontWeight: '700',
    },
    modalInput: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 13,
    },
    modalTextArea: {
        minHeight: 70,
        textAlignVertical: 'top',
    },
    currencyChipsRow: {
        flexDirection: 'row',
        gap: 4,
    },
    currencyChip: {
        width: 32,
        height: 38,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    currencyChipText: {
        fontSize: 13,
    },
    periodChipsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    periodChip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        borderWidth: 1,
    },
    periodChipText: {
        fontSize: 12,
    },
    roleChipRow: {
        flexDirection: 'row',
        gap: 6,
        paddingVertical: 4,
    },
    roleChip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        borderWidth: 1,
    },
    roleChipText: {
        fontSize: 12,
        fontWeight: '600',
    },
    modalActionsRow: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 14,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalCancelBtnText: {
        fontSize: 14,
        fontWeight: '700',
    },
    modalSaveBtn: {
        flex: 1.5,
        paddingVertical: 12,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalSaveBtnText: {
        fontSize: 14,
        fontWeight: '800',
    },
    suggestLabel: {
        fontSize: 11,
        fontWeight: '800',
        textTransform: 'uppercase',
        opacity: 0.6,
        marginTop: 6,
    },
    roleInputRow: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    roleCustomInput: {
        fontSize: 12,
        padding: 0,
    },
    addRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        overflow: 'hidden',
    },
    addInput: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 12,
        fontSize: 13,
    },
    addBtn: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    suggestionsBox: {
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 2,
    },
    suggestBoxLabel: {
        fontSize: 10,
        fontWeight: '800',
        opacity: 0.6,
        marginBottom: 6,
        letterSpacing: 0.5,
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: 12,
    },
    suggestionUserRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        flex: 1,
    },
    suggestionUserInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    suggestionUserName: {
        fontSize: 14,
        fontWeight: '700',
    },
    suggestionUserHandle: {
        fontSize: 12,
        marginTop: 2,
    },
    linkBadge: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    linkBadgeText: {
        fontSize: 12,
        fontWeight: '800',
    },
    staffListRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 10,
        borderRadius: 14,
        borderWidth: 1,
        gap: 10,
    },
    staffListUserRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    staffListInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    staffListName: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    roleMiniBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    roleMiniBadgeText: {
        fontSize: 10,
        fontWeight: '800',
    },
    verifiedBadge: {
        fontSize: 10,
        fontWeight: '600',
    },
    unlinkedBadge: {
        fontSize: 10,
    },
    removeStaffBtn: {
        padding: 6,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 69, 58, 0.08)',
    },
    modalDoneButton: {
        paddingVertical: 12,
        borderRadius: 18,
        alignItems: 'center',
        marginTop: 6,
    },
    modalDoneButtonText: {
        fontSize: 14,
        fontWeight: '800',
    },
});
