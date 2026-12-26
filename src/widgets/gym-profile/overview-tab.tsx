import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { getPlanFeatures } from '@/domains/gym/plan-features';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
    Alert,
    LayoutAnimation,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface OverviewTabProps {
    gymId: string;
    isOwner: boolean;
    amenities: any[];
    equipment: string[];
    plans: any[];
    gallery: string[];
    trainers: any[];
    reviews: any[];
    rating?: number;
    faqs: any[];
    onNavigateTab: (tab: 'Plans' | 'Facilities' | 'Community') => void;
    onOpenReviews: () => void;
    onAddPhoto?: () => void;
}

export function OverviewTab({
    gymId,
    isOwner,
    amenities,
    equipment,
    plans,
    gallery,
    trainers,
    reviews,
    rating,
    faqs: initialFaqs,
    onNavigateTab,
    onOpenReviews,
    onAddPhoto,
}: OverviewTabProps) {
    const [faqs, setFaqs] = useState<any[]>(initialFaqs || []);
    const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
    const [faqForm, setFaqForm] = useState({ id: null as string | null, question: '', answer: '' });
    const [showFaqModal, setShowFaqModal] = useState(false);

    // Stay in sync when the parent refreshes gym data (e.g. after editing)
    const [previousFaqs, setPreviousFaqs] = useState(initialFaqs);
    if (previousFaqs !== initialFaqs) {
        setPreviousFaqs(initialFaqs);
        setFaqs(initialFaqs || []);
    }

    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#FF453A';

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => {});
        }
    };

    const toggleFaq = (id: string) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedFaqId(prev => (prev === id ? null : id));
    };

    const saveFaq = async () => {
        if (!faqForm.question.trim() || !faqForm.answer.trim()) return;
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);

        let updated = faqs;
        if (faqForm.id) {
            updated = faqs.map(f =>
                f.id === faqForm.id
                    ? { ...f, question: faqForm.question.trim(), answer: faqForm.answer.trim() }
                    : f
            );
        } else {
            const newFaq = {
                id: `faq_${Date.now()}`,
                question: faqForm.question.trim(),
                answer: faqForm.answer.trim(),
            };
            updated = [...faqs, newFaq];
        }

        const { error } = await GymService.updateConfig(gymId, { faqs: updated });
        if (error) {
            Alert.alert('Error', 'Failed to save FAQ.');
            return;
        }
        setFaqs(updated);
        setShowFaqModal(false);
        setFaqForm({ id: null, question: '', answer: '' });
    };

    const confirmDeleteFaq = (id: string) => {
        const performDelete = async () => {
            triggerHaptic(Haptics.ImpactFeedbackStyle.Heavy);
            const updated = faqs.filter(f => f.id !== id);
            const { error } = await GymService.updateConfig(gymId, { faqs: updated });
            if (error) {
                Alert.alert('Error', 'Failed to remove FAQ.');
                return;
            }
            setFaqs(updated);
        };

        if (Platform.OS === 'web') {
            if (window.confirm('Delete this FAQ? This cannot be undone.')) {
                performDelete();
            }
        } else {
            Alert.alert('Delete FAQ', 'Delete this FAQ? This cannot be undone.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: performDelete },
            ]);
        }
    };

    const topAmenities = (amenities || []).slice(0, 6);
    const topTrainers = (trainers || []).slice(0, 5);
    const topReview = reviews && reviews.length > 0 ? reviews[0] : null;

    return (
        <View style={styles.container}>
            {/* 1. MEMBERSHIP PLANS CAROUSEL */}
            {plans && plans.length > 0 ? (
                <View style={[styles.card, { backgroundColor: cardBg }]}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="creditcard.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>
                                Plans & Passes ({plans.length})
                            </ThemedText>
                        </View>
                        <TouchableOpacity
                            onPress={() => onNavigateTab('Plans')}
                            style={styles.seeAllLink}
                        >
                            <ThemedText style={[styles.seeAllText, { color: primaryColor }]}>
                                All Plans
                            </ThemedText>
                            <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                        </TouchableOpacity>
                    </View>

                    {plans.length <= 3 ? (
                        <View style={styles.plansRow}>
                            {plans.map((p: any, idx: number) => {
                                const firstPerk = getPlanFeatures(p)[0];
                                const planTitle = p.title || p.name || 'Gym pass';
                                const rawPriceStr = String(p.price || '0');
                                const currency = p.currency || (rawPriceStr.match(/^[^\d\s]+/)?.[0]) || '$';
                                const numericPrice = rawPriceStr.replace(/^[^\d.]+/, '');
                                const formattedPrice = `${currency}${numericPrice}`;
                                const periodText = p.period ? `/ ${p.period}` : '';
                                const isPop = Boolean(p.isPopular);

                                return (
                                    <TouchableOpacity
                                        key={p.id || idx}
                                        activeOpacity={0.75}
                                        onPress={() => onNavigateTab('Plans')}
                                        style={[
                                            styles.planCard,
                                            {
                                                flex: 1,
                                                backgroundColor: 'rgba(255,255,255,0.03)',
                                                borderColor: isPop ? primaryColor : border,
                                            },
                                        ]}
                                    >
                                        <View style={styles.planCardHeader}>
                                            <ThemedText style={styles.planCardTitle} numberOfLines={1}>
                                                {planTitle}
                                            </ThemedText>
                                            {isPop && (
                                                <View style={[styles.popularTag, { backgroundColor: primaryColor + '20' }]}>
                                                    <ThemedText style={[styles.popularTagText, { color: primaryColor }]}>
                                                        ★
                                                    </ThemedText>
                                                </View>
                                            )}
                                        </View>

                                        <View style={styles.planCardPriceRow}>
                                            <ThemedText style={[styles.planCardPrice, { color: primaryColor }]}>
                                                {formattedPrice}
                                            </ThemedText>
                                            {Boolean(periodText) && (
                                                <ThemedText style={[styles.planCardPeriod, { color: secondaryText }]} numberOfLines={1}>
                                                    {periodText}
                                                </ThemedText>
                                            )}
                                        </View>

                                        {firstPerk && (
                                            <ThemedText style={[styles.planCardPerk, { color: secondaryText }]} numberOfLines={1}>
                                                {firstPerk}
                                            </ThemedText>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    ) : (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.plansScroll}
                        >
                            {plans.map((p: any, idx: number) => {
                                const firstPerk = getPlanFeatures(p)[0];
                                const planTitle = p.title || p.name || 'Gym pass';
                                const rawPriceStr = String(p.price || '0');
                                const currency = p.currency || (rawPriceStr.match(/^[^\d\s]+/)?.[0]) || '$';
                                const numericPrice = rawPriceStr.replace(/^[^\d.]+/, '');
                                const formattedPrice = `${currency}${numericPrice}`;
                                const periodText = p.period ? `/ ${p.period}` : '';
                                const isPop = Boolean(p.isPopular);

                                return (
                                    <TouchableOpacity
                                        key={p.id || idx}
                                        activeOpacity={0.75}
                                        onPress={() => onNavigateTab('Plans')}
                                        style={[
                                            styles.planCard,
                                            {
                                                width: 155,
                                                backgroundColor: 'rgba(255,255,255,0.03)',
                                                borderColor: isPop ? primaryColor : border,
                                            },
                                        ]}
                                    >
                                        <View style={styles.planCardHeader}>
                                            <ThemedText style={styles.planCardTitle} numberOfLines={1}>
                                                {planTitle}
                                            </ThemedText>
                                            {isPop && (
                                                <View style={[styles.popularTag, { backgroundColor: primaryColor + '20' }]}>
                                                    <ThemedText style={[styles.popularTagText, { color: primaryColor }]}>
                                                        POPULAR
                                                    </ThemedText>
                                                </View>
                                            )}
                                        </View>

                                        <View style={styles.planCardPriceRow}>
                                            <ThemedText style={[styles.planCardPrice, { color: primaryColor }]}>
                                                {formattedPrice}
                                            </ThemedText>
                                            {Boolean(periodText) && (
                                                <ThemedText style={[styles.planCardPeriod, { color: secondaryText }]} numberOfLines={1}>
                                                    {periodText}
                                                </ThemedText>
                                            )}
                                        </View>

                                        {firstPerk && (
                                            <ThemedText style={[styles.planCardPerk, { color: secondaryText }]} numberOfLines={1}>
                                                {firstPerk}
                                            </ThemedText>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}
                </View>
            ) : null}

            {/* 2. POPULAR AMENITIES & EQUIPMENT CHIPS */}
            <View style={[styles.card, { backgroundColor: cardBg }]}>
                <View style={styles.sectionHeaderRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="sparkles" size={16} color={primaryColor} />
                        <ThemedText style={styles.cardTitle}>Highlights & Gear</ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={() => onNavigateTab('Facilities')}
                        style={styles.seeAllLink}
                    >
                        <ThemedText style={[styles.seeAllText, { color: primaryColor }]}>
                            View All
                        </ThemedText>
                        <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {topAmenities.length > 0 || (equipment && equipment.length > 0) ? (
                    <View style={styles.chipWrap}>
                        {topAmenities.map((a: any, idx: number) => {
                            const name = typeof a === 'string' ? a : a.name;
                            return (
                                <View
                                    key={idx}
                                    style={[
                                        styles.chip,
                                        { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: border },
                                    ]}
                                >
                                    <IconSymbol name="checkmark.circle.fill" size={12} color={primaryColor} />
                                    <ThemedText style={styles.chipText}>{name}</ThemedText>
                                </View>
                            );
                        })}
                        {(equipment || []).slice(0, 3).map((e: string, idx: number) => (
                            <View
                                key={`eq_${idx}`}
                                style={[
                                    styles.chip,
                                    { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: border },
                                ]}
                            >
                                <IconSymbol name="dumbbell.fill" size={11} color={secondaryText} />
                                <ThemedText style={[styles.chipText, { color: secondaryText }]}>{e}</ThemedText>
                            </View>
                        ))}
                    </View>
                ) : (
                    <ThemedText style={[styles.emptyHint, { color: secondaryText }]}>
                        No amenities or equipment details listed yet.
                    </ThemedText>
                )}
            </View>

            {/* 3. PHOTO GALLERY PREVIEW STRIP */}
            {gallery && gallery.length > 0 ? (
                <View style={[styles.card, { backgroundColor: cardBg }]}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="photo.on.rectangle.angled" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>Facility Photos ({gallery.length})</ThemedText>
                        </View>
                        <TouchableOpacity
                            onPress={() => onNavigateTab('Facilities')}
                            style={styles.seeAllLink}
                        >
                            <ThemedText style={[styles.seeAllText, { color: primaryColor }]}>
                                All Photos
                            </ThemedText>
                            <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.galleryScroll}
                    >
                        {gallery.slice(0, 6).map((imgUrl, index) => (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.8}
                                onPress={() => {
                                    setSelectedPhotoIndex(index);
                                    setViewerVisible(true);
                                }}
                                style={[styles.thumbWrap, { borderColor: border }]}
                            >
                                <Image
                                    source={{ uri: imgUrl }}
                                    style={styles.thumbImage}
                                    contentFit="cover"
                                    transition={200}
                                />
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <ImageViewerModal
                        visible={viewerVisible}
                        images={gallery}
                        initialIndex={selectedPhotoIndex}
                        onClose={() => setViewerVisible(false)}
                    />
                </View>
            ) : null}

            {/* 4. TRAINER SPOTLIGHT */}
            {topTrainers.length > 0 && (
                <View style={[styles.card, { backgroundColor: cardBg }]}>
                    <View style={styles.sectionHeaderRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="person.2.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.cardTitle}>Coaches & Staff</ThemedText>
                        </View>
                        <TouchableOpacity
                            onPress={() => onNavigateTab('Community')}
                            style={styles.seeAllLink}
                        >
                            <ThemedText style={[styles.seeAllText, { color: primaryColor }]}>
                                All Staff
                            </ThemedText>
                            <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.trainersScroll}
                    >
                        {topTrainers.map((t: any, idx: number) => {
                            const name = t.name || t.trainer_name || 'Coach';
                            const role = t.specialty || t.role || 'Fitness Trainer';
                            const avatar = t.avatar_url || t.photo_url || '';

                            return (
                                <View
                                    key={t.id || idx}
                                    style={[
                                        styles.trainerCard,
                                        { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: border },
                                    ]}
                                >
                                    <Avatar uri={avatar} size={48} name={name} />
                                    <ThemedText style={styles.trainerName} numberOfLines={1}>
                                        {name}
                                    </ThemedText>
                                    <ThemedText style={[styles.trainerRole, { color: primaryColor }]} numberOfLines={1}>
                                        {role}
                                    </ThemedText>
                                </View>
                            );
                        })}
                    </ScrollView>
                </View>
            )}

            {/* 5. REVIEWS & RATING HIGHLIGHT */}
            <View style={[styles.card, { backgroundColor: cardBg }]}>
                <View style={styles.sectionHeaderRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="star.fill" size={16} color="#FFB800" />
                        <ThemedText style={styles.cardTitle}>
                            Reviews {rating ? `(${rating.toFixed(1)} ★)` : ''}
                        </ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={onOpenReviews}
                        style={styles.seeAllLink}
                    >
                        <ThemedText style={[styles.seeAllText, { color: primaryColor }]}>
                            {reviews && reviews.length > 0 ? `See all (${reviews.length})` : 'Write review'}
                        </ThemedText>
                        <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                    </TouchableOpacity>
                </View>

                {topReview ? (
                    <View style={[styles.topReviewBox, { borderColor: border }]}>
                        <View style={styles.reviewAuthorRow}>
                            <Avatar uri={topReview.userAvatar} size={32} name={topReview.userName} />
                            <View style={{ flex: 1 }}>
                                <ThemedText style={styles.reviewAuthorName}>{topReview.userName}</ThemedText>
                                <View style={styles.starRow}>
                                    {[1, 2, 3, 4, 5].map(s => (
                                        <IconSymbol
                                            key={s}
                                            name="star.fill"
                                            size={10}
                                            color={s <= topReview.rating ? '#FFB800' : 'rgba(255,255,255,0.2)'}
                                        />
                                    ))}
                                </View>
                            </View>
                        </View>
                        <ThemedText style={[styles.reviewText, { color: secondaryText }]} numberOfLines={2}>
                            {`"${topReview.comment}"`}
                        </ThemedText>
                    </View>
                ) : (
                    <ThemedText style={[styles.emptyHint, { color: secondaryText }]}>
                        No reviews yet. Be the first to review this gym!
                    </ThemedText>
                )}
            </View>

            {/* 6. FAQ ACCORDION SECTION */}
            <View style={[styles.card, { backgroundColor: cardBg }]}>
                <View style={styles.sectionHeaderRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="questionmark.circle.fill" size={16} color={primaryColor} />
                        <ThemedText style={styles.cardTitle}>Frequently Asked Questions</ThemedText>
                    </View>
                    {isOwner && (
                        <TouchableOpacity
                            onPress={() => {
                                setFaqForm({ id: null, question: '', answer: '' });
                                setShowFaqModal(true);
                            }}
                            style={[styles.addFaqPill, { backgroundColor: primaryColor + '15' }]}
                        >
                            <IconSymbol name="plus" size={12} color={primaryColor} />
                            <ThemedText style={[styles.addFaqPillText, { color: primaryColor }]}>Add</ThemedText>
                        </TouchableOpacity>
                    )}
                </View>

                {faqs.length > 0 ? (
                    <View style={{ gap: 8 }}>
                        {faqs.map((f: any) => {
                            const isExpanded = expandedFaqId === f.id;
                            return (
                                <View
                                    key={f.id}
                                    style={[
                                        styles.faqItem,
                                        {
                                            backgroundColor: 'rgba(255,255,255,0.03)',
                                            borderColor: isExpanded ? primaryColor : border,
                                        },
                                    ]}
                                >
                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() => toggleFaq(f.id)}
                                        style={styles.faqQuestionRow}
                                    >
                                        <ThemedText style={styles.faqQuestionText}>{f.question}</ThemedText>
                                        <IconSymbol
                                            name={isExpanded ? 'chevron.up' : 'chevron.down'}
                                            size={14}
                                            color={isExpanded ? primaryColor : secondaryText}
                                        />
                                    </TouchableOpacity>

                                    {isExpanded && (
                                        <View style={styles.faqAnswerContainer}>
                                            <ThemedText style={[styles.faqAnswerText, { color: secondaryText }]}>
                                                {f.answer}
                                            </ThemedText>
                                            {isOwner && (
                                                <View style={styles.faqOwnerActions}>
                                                    <TouchableOpacity
                                                        onPress={() => {
                                                            setFaqForm({
                                                                id: f.id,
                                                                question: f.question,
                                                                answer: f.answer,
                                                            });
                                                            setShowFaqModal(true);
                                                        }}
                                                        style={styles.faqActionButton}
                                                    >
                                                        <IconSymbol name="pencil" size={12} color={primaryColor} />
                                                        <ThemedText style={{ color: primaryColor, fontSize: 12 }}>
                                                            Edit
                                                        </ThemedText>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => confirmDeleteFaq(f.id)}
                                                        style={styles.faqActionButton}
                                                    >
                                                        <IconSymbol name="trash" size={12} color={errorColor} />
                                                        <ThemedText style={{ color: errorColor, fontSize: 12 }}>
                                                            Delete
                                                        </ThemedText>
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                ) : (
                    <ThemedText style={[styles.emptyHint, { color: secondaryText }]}>
                        No questions listed yet.
                    </ThemedText>
                )}
            </View>

            {/* MODAL: ADD / EDIT FAQ */}
            {isOwner && showFaqModal && (
                <Modal visible={showFaqModal} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowFaqModal(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
                            <View style={styles.sectionHeaderRow}>
                                <ThemedText style={styles.cardTitle}>
                                    {faqForm.id ? 'Edit FAQ' : 'Add FAQ'}
                                </ThemedText>
                                <TouchableOpacity onPress={() => setShowFaqModal(false)}>
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            </View>

                            <View style={{ gap: 12, marginVertical: 14 }}>
                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Question</ThemedText>
                                    <TextInput
                                        style={[styles.modalInput, { borderColor: border, color: textColor }]}
                                        placeholder="e.g. Are lockers provided?"
                                        placeholderTextColor={secondaryText}
                                        value={faqForm.question}
                                        onChangeText={t => setFaqForm(p => ({ ...p, question: t }))}
                                    />
                                </View>
                                <View style={{ gap: 6 }}>
                                    <ThemedText style={styles.fieldLabel}>Answer</ThemedText>
                                    <TextInput
                                        style={[
                                            styles.modalInput,
                                            { height: 80, borderColor: border, color: textColor, textAlignVertical: 'top', paddingTop: 8 },
                                        ]}
                                        placeholder="Type clear answer..."
                                        placeholderTextColor={secondaryText}
                                        multiline
                                        value={faqForm.answer}
                                        onChangeText={t => setFaqForm(p => ({ ...p, answer: t }))}
                                    />
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={saveFaq}
                                style={[styles.primaryActionBtn, { backgroundColor: primaryColor }]}
                            >
                                <ThemedText style={[styles.primaryActionBtnText, { color: backgroundColor }]}>
                                    {faqForm.id ? 'Save Changes' : 'Add FAQ'}
                                </ThemedText>
                            </TouchableOpacity>
                        </Pressable>
                    </Pressable>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingBottom: 32,
        gap: 14,
    },
    card: {
        borderRadius: 20,
        paddingVertical: 16,
        gap: 14,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    titleWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    seeAllLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    seeAllText: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    plansRow: {
        flexDirection: 'row',
        gap: 8,
    },
    plansScroll: {
        gap: 8,
        paddingRight: 8,
    },
    planCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 12,
        gap: 6,
        justifyContent: 'space-between',
    },
    planCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 4,
    },
    planCardTitle: {
        fontSize: 14,
        fontWeight: '800',
        flex: 1,
    },
    popularTag: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
    },
    popularTagText: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    planCardPriceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },
    planCardPrice: {
        fontSize: 20,
        fontWeight: '900',
    },
    planCardPeriod: {
        fontSize: 11,
        fontWeight: '600',
    },
    planCardPerk: {
        fontSize: 11,
        marginTop: 2,
    },
    primaryActionBtn: {
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    primaryActionBtnText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '800',
    },
    chipWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 14,
        borderWidth: 1,
    },
    chipText: {
        fontSize: 12.5,
        fontWeight: '700',
    },
    galleryScroll: {
        gap: 8,
        paddingRight: 8,
    },
    thumbWrap: {
        width: 110,
        height: 84,
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
    },
    thumbImage: {
        width: '100%',
        height: '100%',
    },
    trainersScroll: {
        gap: 10,
        paddingRight: 8,
    },
    trainerCard: {
        width: 110,
        borderRadius: 16,
        borderWidth: 1,
        padding: 12,
        alignItems: 'center',
        gap: 6,
    },
    trainerName: {
        fontSize: 12,
        fontWeight: '800',
        textAlign: 'center',
    },
    trainerRole: {
        fontSize: 10.5,
        fontWeight: '600',
        textAlign: 'center',
    },
    topReviewBox: {
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        gap: 8,
        backgroundColor: 'rgba(255,255,255,0.02)',
    },
    reviewAuthorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    reviewAuthorName: {
        fontSize: 12.5,
        fontWeight: '800',
    },
    starRow: {
        flexDirection: 'row',
        gap: 2,
        marginTop: 2,
    },
    reviewText: {
        fontSize: 12.5,
        lineHeight: 18,
        fontStyle: 'italic',
    },
    emptyHint: {
        fontSize: 12.5,
        lineHeight: 18,
    },
    addFaqPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
    },
    addFaqPillText: {
        fontSize: 11.5,
        fontWeight: '800',
    },
    faqItem: {
        borderRadius: 16,
        borderWidth: 1,
        overflow: 'hidden',
    },
    faqQuestionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 14,
    },
    faqQuestionText: {
        fontSize: 13.5,
        fontWeight: '800',
        flex: 1,
        marginRight: 8,
    },
    faqAnswerContainer: {
        paddingHorizontal: 14,
        paddingBottom: 14,
        gap: 8,
    },
    faqAnswerText: {
        fontSize: 12.5,
        lineHeight: 19,
    },
    faqOwnerActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 4,
    },
    faqActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.75)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 420,
        borderRadius: 24,
        borderWidth: 1,
        padding: 20,
    },
    fieldLabel: {
        fontSize: 12,
        fontWeight: '700',
    },
    modalInput: {
        height: 44,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        fontSize: 14,
    },
});

