import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Exercise, FitnessTrackingService } from '@/services/fitness-tracking.service';
import { Image } from 'expo-image';
import { ExerciseMedia, isVideoUrl } from '@/components/ExerciseMedia';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function matchesMuscleFilter(ex: Exercise, selectedMuscle: string): boolean {
    if (selectedMuscle === 'All') return true;

    const sm = selectedMuscle.toLowerCase();
    const tm = (ex.target_muscle || '').toLowerCase();
    const bp = (ex.body_part || '').toLowerCase();
    const mw = (ex.muscles_worked || []).map((m) => m.toLowerCase());
    const smList = (ex.secondary_muscles || []).map((m) => m.toLowerCase());

    const combinedStr = [tm, bp, ...mw, ...smList].join(' ');

    if (combinedStr.includes(sm)) return true;

    if (sm.includes('back')) {
        return combinedStr.includes('back') || combinedStr.includes('lat') || combinedStr.includes('trap');
    }
    if (sm.includes('chest') || sm.includes('pectoral')) {
        return combinedStr.includes('chest') || combinedStr.includes('pectoral');
    }
    if (sm.includes('quad')) {
        return combinedStr.includes('quad');
    }
    if (sm.includes('arm') || sm.includes('bicep') || sm.includes('tricep')) {
        return combinedStr.includes('arm') || combinedStr.includes('bicep') || combinedStr.includes('tricep');
    }
    if (sm.includes('shoulder') || sm.includes('delt')) {
        return combinedStr.includes('shoulder') || combinedStr.includes('delt');
    }
    if (sm.includes('abs') || sm.includes('core')) {
        return combinedStr.includes('abs') || combinedStr.includes('core') || combinedStr.includes('oblique') || combinedStr.includes('waist');
    }

    return false;
}

export interface ExerciseLibraryProps {
    onSelectExercise?: (exercise: Exercise) => void;
    selectionMode?: boolean;
    selectedExerciseIds?: string[];
}

function getExerciseMedia(exercise: (Exercise & { gifUrl?: string; mediaUrl?: string }) | null) {
    const uri = exercise?.gif_url || exercise?.gifUrl || exercise?.media_url || exercise?.mediaUrl;
    const posterUri = [exercise?.poster_url, exercise?.media_url, exercise?.mediaUrl]
        .find(url => url && !isVideoUrl(url));
    return { uri, posterUri };
}

export function ExerciseLibrary({ onSelectExercise, selectionMode, selectedExerciseIds = [] }: ExerciseLibraryProps = {}) {
    const insets = useSafeAreaInsets();
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');
    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');

    const equipButtonRef = useRef<any>(null);
    const muscleButtonRef = useRef<any>(null);
    const [activeDropdown, setActiveDropdown] = useState<'equipment' | 'muscle' | null>(null);
    const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 220, left: 16 });

    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedTargetMuscle, setSelectedTargetMuscle] = useState('All');
    const [selectedEquipment, setSelectedEquipment] = useState('All');
    const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
    const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

    // Dynamically derived categories from exercises
    const categoriesList = useMemo(() => {
        const set = new Set<string>();
        exercises.forEach((ex) => {
            if (ex.category) set.add(ex.category);
        });
        const preferredOrder = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Mobility'];
        const list = Array.from(set).sort((a, b) => {
            const idxA = preferredOrder.indexOf(a);
            const idxB = preferredOrder.indexOf(b);
            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
            if (idxA !== -1) return -1;
            if (idxB !== -1) return 1;
            return a.localeCompare(b);
        });
        return ['All', ...list];
    }, [exercises]);

    // Dynamically derived equipment options from exercises
    const equipmentOptionsList = useMemo(() => {
        const set = new Set<string>();
        exercises.forEach((ex) => {
            if (ex.equipment) set.add(ex.equipment);
            if (ex.equipment_type) set.add(ex.equipment_type);
        });
        return ['All', ...Array.from(set).sort()];
    }, [exercises]);

    // Dynamically derived target muscle options for selected category
    const targetMuscleOptionsList = useMemo(() => {
        const set = new Set<string>();
        exercises.forEach((ex) => {
            const catQuery = selectedCategory.toLowerCase();
            const catMatch =
                selectedCategory === 'All' ||
                (ex.category && ex.category.toLowerCase().includes(catQuery)) ||
                (ex.body_part && ex.body_part.toLowerCase().includes(catQuery));

            if (catMatch) {
                if (ex.target_muscle) set.add(ex.target_muscle);
                if (ex.muscles_worked) ex.muscles_worked.forEach((m) => set.add(m));
            }
        });
        return ['All', ...Array.from(set).sort()];
    }, [exercises, selectedCategory]);

    const handleAddExercise = (item: Exercise) => {
        if (onSelectExercise) {
            onSelectExercise(item);
            setRecentlyAddedId(item.id);
            setTimeout(() => setRecentlyAddedId(null), 1200);
        }
    };

    const toggleEquipmentDropdown = () => {
        if (activeDropdown === 'equipment') {
            setActiveDropdown(null);
            return;
        }
        equipButtonRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
            if (y && height) {
                setPopoverPos({
                    top: y + height + 6,
                    left: Math.max(12, x),
                });
            }
            setActiveDropdown('equipment');
        });
    };

    const toggleMuscleDropdown = () => {
        if (activeDropdown === 'muscle') {
            setActiveDropdown(null);
            return;
        }
        muscleButtonRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
            if (y && height) {
                setPopoverPos({
                    top: y + height + 6,
                    left: Math.max(12, x),
                });
            }
            setActiveDropdown('muscle');
        });
    };

    const handleCategorySelect = (cat: string) => {
        setSelectedCategory(cat);
        setSelectedTargetMuscle('All');
    };

    useEffect(() => {
        loadExercises();
    }, []);

    const loadExercises = async () => {
        setLoading(true);
        const { data } = await FitnessTrackingService.getExercises();
        if (data) {
            setExercises(data);
        }
        setLoading(false);
    };

    const filteredExercises = exercises.filter((ex) => {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
            !query ||
            ex.name.toLowerCase().includes(query) ||
            (ex.target_muscle && ex.target_muscle.toLowerCase().includes(query)) ||
            (ex.body_part && ex.body_part.toLowerCase().includes(query)) ||
            (ex.equipment && ex.equipment.toLowerCase().includes(query));
        const catQuery = selectedCategory.toLowerCase();
        const matchesCategory =
            selectedCategory === 'All' ||
            (ex.category && ex.category.toLowerCase().includes(catQuery)) ||
            (ex.body_part && ex.body_part.toLowerCase().includes(catQuery)) ||
            (ex.target_muscle && ex.target_muscle.toLowerCase().includes(catQuery)) ||
            (ex.muscles_worked && ex.muscles_worked.some((m) => m.toLowerCase().includes(catQuery)));
        const matchesTargetMuscle = matchesMuscleFilter(ex, selectedTargetMuscle);
        const matchesEquipment =
            selectedEquipment === 'All' ||
            (ex.equipment && ex.equipment.toLowerCase().includes(selectedEquipment.toLowerCase()));
        return matchesSearch && matchesCategory && matchesTargetMuscle && matchesEquipment;
    });

    const detailMedia = getExerciseMedia(selectedExercise);

    const renderExerciseItem = ({ item }: { item: Exercise }) => {
        const { uri, posterUri } = getExerciseMedia(item);
        const thumbnailUri = isVideoUrl(uri) ? posterUri : uri || posterUri;
        return (
            <Pressable
                style={[styles.exerciseCard, { backgroundColor: cardBg, borderColor }]}
                onPress={() => setSelectedExercise(item)}
            >
                <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                        <ThemedText style={styles.exerciseName}>{item.name}</ThemedText>
                        <View style={styles.badgesRow}>
                            <View style={[styles.categoryBadge, { backgroundColor: primaryColor + '20' }]}>
                                <ThemedText style={[styles.categoryText, { color: primaryColor }]}>
                                    {item.category}
                                </ThemedText>
                            </View>
                            {item.target_muscle && (
                                <View style={[styles.targetBadge, { backgroundColor: '#F2F4F718' }]}>
                                    <ThemedText style={[styles.targetText, { color: secondaryText }]}>
                                        {item.target_muscle}
                                    </ThemedText>
                                </View>
                            )}
                            {item.gif_url ? (
                                <View style={[styles.targetBadge, { backgroundColor: '#00E67620' }]}>
                                    <ThemedText style={[styles.targetText, { color: '#00E676', fontWeight: '700' }]}>
                                        {isVideoUrl(item.gif_url) ? '🎥 3D' : '🎬 GIF'}
                                    </ThemedText>
                                </View>
                            ) : null}
                        </View>
                    </View>
                    {thumbnailUri ? (
                        <View style={styles.thumbnailWrapper}>
                            <ExerciseMedia
                                uri={thumbnailUri}
                                posterUri={posterUri}
                                style={styles.thumbnail}
                                contentFit="cover"
                            />
                        </View>
                    ) : null}
                </View>

                <ThemedText style={[styles.muscleText, { color: secondaryText }]} numberOfLines={1}>
                    {item.muscles_worked?.join(', ') || item.target_muscle || 'General'}
                </ThemedText>

                <View style={styles.cardFooter}>
                    <View style={styles.equipmentInfo}>
                        <IconSymbol name="dumbbell.fill" size={13} color={secondaryText} />
                        <ThemedText style={[styles.equipmentText, { color: secondaryText }]}>
                            {item.equipment || 'Bodyweight'}
                        </ThemedText>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        {onSelectExercise ? (
                            <Pressable
                                style={[
                                    styles.cardAddBtn,
                                    {
                                        backgroundColor: selectedExerciseIds.includes(item.id) || recentlyAddedId === item.id ? '#00E676' : primaryColor,
                                    },
                                ]}
                                onPress={(e) => {
                                    e.stopPropagation();
                                    handleAddExercise(item);
                                }}
                            >
                                <IconSymbol
                                    name={selectedExerciseIds.includes(item.id) || recentlyAddedId === item.id ? 'checkmark' : 'plus'}
                                    size={13}
                                    color="#FFF"
                                />
                                <ThemedText style={styles.cardAddBtnText}>
                                    {selectedExerciseIds.includes(item.id) || recentlyAddedId === item.id ? 'Added' : 'Add'}
                                </ThemedText>
                            </Pressable>
                        ) : null}
                        <Pressable
                            style={styles.learnMoreRow}
                            onPress={() => setSelectedExercise(item)}
                        >
                            <ThemedText style={[styles.learnMoreText, { color: primaryColor }]}>Details</ThemedText>
                            <IconSymbol name="chevron.right" size={12} color={primaryColor} />
                        </Pressable>
                    </View>
                </View>
            </Pressable>
        );
    };

    return (
        <View style={[styles.container, { paddingBottom: insets.bottom + 16 }]}>
            {/* Search Bar */}
            <View style={[styles.searchContainer, { backgroundColor: cardBg, borderColor }]}>
                <IconSymbol name="magnifyingglass" size={18} color={secondaryText} />
                <TextInput
                    style={[styles.searchInput, { color: textColor }]}
                    placeholder="Search 400+ 3D exercises & movements..."
                    placeholderTextColor={secondaryText}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCorrect={false}
                />
                {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                        <IconSymbol name="xmark" size={16} color={secondaryText} />
                    </Pressable>
                )}
            </View>

            {/* Primary Category Filter Bar */}
            <View style={styles.filterWrapper}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={categoriesList}
                    renderItem={({ item }) => {
                        const isSelected = selectedCategory === item;
                        return (
                            <Pressable
                                style={[
                                    styles.categoryBtn,
                                    {
                                        backgroundColor: isSelected ? primaryColor : cardBg,
                                        borderColor: isSelected ? primaryColor : borderColor,
                                    },
                                ]}
                                onPress={() => handleCategorySelect(item)}
                            >
                                <ThemedText
                                    style={[
                                        styles.categoryBtnText,
                                        { color: isSelected ? '#FFF' : secondaryText, fontWeight: isSelected ? '700' : '500' },
                                    ]}
                                >
                                    {item}
                                </ThemedText>
                            </Pressable>
                        );
                    }}
                    keyExtractor={(item) => `cat-${item}`}
                    contentContainerStyle={styles.filterList}
                />
            </View>

            {/* Sub-Filter Toolbar: Dropdowns on Left, Right-Aligned Clean Count Label */}
            <View style={styles.subToolbarRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
                    {/* 1. Target Muscle Dropdown Trigger */}
                    <View ref={muscleButtonRef} collapsable={false}>
                        <Pressable
                            style={[
                                styles.activePill,
                                {
                                    backgroundColor: selectedTargetMuscle !== 'All' ? '#00E67620' : cardBg,
                                    borderColor: selectedTargetMuscle !== 'All' ? '#00E676' : borderColor,
                                },
                            ]}
                            onPress={toggleMuscleDropdown}
                        >
                            <IconSymbol name="flame.fill" size={11} color={selectedTargetMuscle !== 'All' ? '#00E676' : secondaryText} />
                            <ThemedText style={[styles.activePillText, { color: selectedTargetMuscle !== 'All' ? '#00E676' : secondaryText }]}>
                                Muscle: {selectedTargetMuscle === 'All' ? 'All' : selectedTargetMuscle} {activeDropdown === 'muscle' ? '▴' : '▾'}
                            </ThemedText>
                        </Pressable>
                    </View>

                    {/* 2. Equipment Dropdown Trigger */}
                    <View ref={equipButtonRef} collapsable={false}>
                        <Pressable
                            style={[
                                styles.activePill,
                                {
                                    backgroundColor: selectedEquipment !== 'All' ? primaryColor + '20' : cardBg,
                                    borderColor: selectedEquipment !== 'All' ? primaryColor : borderColor,
                                },
                            ]}
                            onPress={toggleEquipmentDropdown}
                        >
                            <IconSymbol name="dumbbell.fill" size={11} color={selectedEquipment !== 'All' ? primaryColor : secondaryText} />
                            <ThemedText style={[styles.activePillText, { color: selectedEquipment !== 'All' ? primaryColor : secondaryText }]}>
                                Equip: {selectedEquipment} {activeDropdown === 'equipment' ? '▴' : '▾'}
                            </ThemedText>
                        </Pressable>
                    </View>

                    {/* Reset Button (If filters active) */}
                    {(selectedCategory !== 'All' || selectedTargetMuscle !== 'All' || selectedEquipment !== 'All' || searchQuery.length > 0) && (
                        <Pressable
                            style={styles.resetBtn}
                            onPress={() => { handleCategorySelect('All'); setSelectedEquipment('All'); setSearchQuery(''); setActiveDropdown(null); }}
                            hitSlop={8}
                        >
                            <ThemedText style={styles.resetBtnText}>Reset</ThemedText>
                        </Pressable>
                    )}
                </ScrollView>

                {/* Right Side: Clean Exercise Counter Label */}
                <View style={styles.countContainer}>
                    <ThemedText style={[styles.countTextLabel, { color: secondaryText }]}>
                        <ThemedText style={[styles.countNumber, { color: textColor }]}>{filteredExercises.length.toLocaleString()}</ThemedText> ex
                    </ThemedText>
                </View>
            </View>

            {/* Floating Popover Dropdown Menu (Handles both Muscle & Equipment) */}
            <Modal
                visible={!!activeDropdown}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setActiveDropdown(null)}
            >
                <Pressable style={styles.modalBackdropOverlay} onPress={() => setActiveDropdown(null)}>
                    <Pressable
                        style={[
                            styles.floatingPopoverCard,
                            {
                                backgroundColor: cardBg,
                                borderColor,
                                top: popoverPos.top,
                                left: popoverPos.left,
                            },
                        ]}
                    >
                        <ScrollView style={{ maxHeight: 280 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                            {activeDropdown === 'equipment' &&
                                equipmentOptionsList.map((eq, index) => {
                                    const isSelected = selectedEquipment === eq;
                                    const isLast = index === equipmentOptionsList.length - 1;
                                    return (
                                        <Pressable
                                            key={eq}
                                            style={[
                                                styles.popoverItem,
                                                !isLast && { borderBottomWidth: 1, borderBottomColor: borderColor + '30' },
                                                isSelected && { backgroundColor: primaryColor + '15' },
                                            ]}
                                            onPress={() => {
                                                setSelectedEquipment(eq);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <ThemedText
                                                style={[
                                                    styles.popoverItemText,
                                                    { color: isSelected ? primaryColor : textColor },
                                                    isSelected && { fontWeight: '700' },
                                                ]}
                                            >
                                                {eq === 'All' ? 'All Equipment' : eq}
                                            </ThemedText>
                                            {isSelected && <IconSymbol name="checkmark" size={14} color={primaryColor} />}
                                        </Pressable>
                                    );
                                })}

                            {activeDropdown === 'muscle' &&
                                targetMuscleOptionsList.map((musc, index) => {
                                    const isSelected = selectedTargetMuscle === musc;
                                    const isLast = index === targetMuscleOptionsList.length - 1;
                                    return (
                                        <Pressable
                                            key={musc}
                                            style={[
                                                styles.popoverItem,
                                                !isLast && { borderBottomWidth: 1, borderBottomColor: borderColor + '30' },
                                                isSelected && { backgroundColor: '#00E67615' },
                                            ]}
                                            onPress={() => {
                                                setSelectedTargetMuscle(musc);
                                                setActiveDropdown(null);
                                            }}
                                        >
                                            <ThemedText
                                                style={[
                                                    styles.popoverItemText,
                                                    { color: isSelected ? '#00E676' : textColor },
                                                    isSelected && { fontWeight: '700' },
                                                ]}
                                            >
                                                {musc === 'All' ? (selectedCategory === 'All' ? 'All Muscles' : `All ${selectedCategory}`) : musc}
                                            </ThemedText>
                                            {isSelected && <IconSymbol name="checkmark" size={14} color="#00E676" />}
                                        </Pressable>
                                    );
                                })}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>

            {loading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color={primaryColor} />
                    <ThemedText style={{ color: secondaryText, marginTop: 12 }}>Loading 1,300+ exercises...</ThemedText>
                </View>
            ) : (
                <FlatList
                    data={filteredExercises}
                    renderItem={renderExerciseItem}
                    keyExtractor={(item) => item.id || item.external_id || item.name}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.centerContainer}>
                            <IconSymbol name="magnifyingglass" size={28} color={secondaryText} />
                            <ThemedText style={[styles.emptyTitle, { color: textColor }]}>No exercises found</ThemedText>
                            <ThemedText style={[styles.emptySub, { color: secondaryText }]}>
                                Try searching for another movement, muscle group, or equipment.
                            </ThemedText>
                        </View>
                    }
                />
            )}

            {/* Exercise Detail / Instructions Modal */}
            <Modal
                visible={!!selectedExercise}
                animationType="slide"
                transparent={false}
                onRequestClose={() => setSelectedExercise(null)}
            >
                <View style={[styles.modalRoot, { backgroundColor: bgColor, paddingTop: insets.top }]}>
                    <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
                        <Pressable onPress={() => setSelectedExercise(null)} hitSlop={12}>
                            <ThemedText style={{ color: primaryColor, fontSize: 16 }}>Done</ThemedText>
                        </Pressable>
                        <ThemedText style={styles.modalHeaderTitle} numberOfLines={1}>
                            {selectedExercise?.name}
                        </ThemedText>
                        <View style={{ width: 40 }} />
                    </View>

                    <ScrollView
                        style={{ flex: 1 }}
                        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 16 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {(detailMedia.uri || detailMedia.posterUri) ? (
                            <View style={[styles.mediaContainer, { borderColor, backgroundColor: '#F6F7F8' }]}>
                                <ExerciseMedia
                                    uri={detailMedia.uri}
                                    posterUri={detailMedia.posterUri}
                                    showVideoError
                                    style={styles.mediaImage}
                                    contentFit="cover"
                                />
                            </View>
                        ) : null}

                        {/* Title & Muscle Tags */}
                        <View style={[styles.detailCard, { backgroundColor: cardBg, borderColor }]}>
                            <ThemedText style={styles.detailTitle}>{selectedExercise?.name}</ThemedText>
                            <View style={styles.badgesRow}>
                                <View style={[styles.categoryBadge, { backgroundColor: primaryColor + '20' }]}>
                                    <ThemedText style={[styles.categoryText, { color: primaryColor }]}>
                                        {selectedExercise?.category}
                                    </ThemedText>
                                </View>
                                {selectedExercise?.target_muscle && (
                                    <View style={[styles.targetBadge, { backgroundColor: '#F2F4F720' }]}>
                                        <ThemedText style={[styles.targetText, { color: secondaryText }]}>
                                            Target: {selectedExercise.target_muscle}
                                        </ThemedText>
                                    </View>
                                )}
                                {selectedExercise?.equipment && (
                                    <View style={[styles.targetBadge, { backgroundColor: '#F2F4F720' }]}>
                                        <ThemedText style={[styles.targetText, { color: secondaryText }]}>
                                            Equipment: {selectedExercise.equipment}
                                        </ThemedText>
                                    </View>
                                )}
                            </View>

                            {selectedExercise?.muscles_worked && selectedExercise.muscles_worked.length > 0 ? (
                                <View style={{ marginTop: 10 }}>
                                    <ThemedText style={{ fontSize: 12, color: secondaryText, fontWeight: '600' }}>
                                        Muscles Involved:
                                    </ThemedText>
                                    <ThemedText style={{ fontSize: 13, marginTop: 2, color: textColor }}>
                                        {selectedExercise.muscles_worked.join(', ')}
                                    </ThemedText>
                                </View>
                            ) : null}

                            {selectedExercise?.secondary_muscles && selectedExercise.secondary_muscles.length > 0 ? (
                                <View style={{ marginTop: 8 }}>
                                    <ThemedText style={{ fontSize: 12, color: secondaryText, fontWeight: '600' }}>
                                        Secondary Muscles:
                                    </ThemedText>
                                    <ThemedText style={{ fontSize: 13, marginTop: 2, color: secondaryText }}>
                                        {selectedExercise.secondary_muscles.join(', ')}
                                    </ThemedText>
                                </View>
                            ) : null}
                        </View>

                        {/* Step-by-Step Instructions */}
                        {selectedExercise?.instructions && selectedExercise.instructions.length > 0 ? (
                            <View style={[styles.detailCard, { backgroundColor: cardBg, borderColor }]}>
                                <ThemedText style={styles.sectionHeaderTitle}>Instructions</ThemedText>
                                <View style={{ gap: 12, marginTop: 8 }}>
                                    {selectedExercise.instructions.map((step, idx) => (
                                        <View key={idx} style={styles.stepRow}>
                                            <View style={[styles.stepNumber, { backgroundColor: primaryColor + '20' }]}>
                                                <ThemedText style={[styles.stepNumberText, { color: primaryColor }]}>
                                                    {idx + 1}
                                                </ThemedText>
                                            </View>
                                            <ThemedText style={styles.stepText}>{step}</ThemedText>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        ) : null}

                        {onSelectExercise && selectedExercise ? (
                            <Pressable
                                style={[styles.selectCtaBtn, { backgroundColor: primaryColor }]}
                                onPress={() => {
                                    onSelectExercise(selectedExercise);
                                    setSelectedExercise(null);
                                }}
                            >
                                <IconSymbol name="plus.circle.fill" size={18} color="#FFF" />
                                <ThemedText style={styles.selectCtaBtnText}>Add to Workout / Routine</ThemedText>
                            </Pressable>
                        ) : null}
                    </ScrollView>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        height: 44,
        borderRadius: 12,
        borderWidth: 1,
        marginBottom: 12,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
    },
    filterSegmentContainer: {
        flexDirection: 'row',
        borderRadius: 12,
        padding: 3,
        borderWidth: 1,
        marginBottom: 8,
        gap: 4,
    },
    filterSegmentTab: {
        flex: 1,
        paddingVertical: 6,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterSegmentText: {
        fontSize: 12,
    },
    filterWrapper: {
        marginBottom: 8,
    },
    subToolbarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
        gap: 8,
    },
    resetBtn: {
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    resetBtnText: {
        fontSize: 11,
        color: '#F04438',
        fontWeight: '700',
    },
    countContainer: {
        paddingLeft: 4,
    },
    countTextLabel: {
        fontSize: 12,
    },
    countNumber: {
        fontWeight: '700',
    },
    activePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
        borderWidth: 1,
    },
    activePillText: {
        fontSize: 11,
        fontWeight: '700',
    },
    modalBackdropOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    floatingPopoverCard: {
        position: 'absolute',
        top: 195,
        left: 16,
        width: 190,
        borderRadius: 14,
        borderWidth: 1,
        paddingVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.45,
        shadowRadius: 14,
        elevation: 12,
    },
    popoverItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 14,
    },
    popoverItemText: {
        fontSize: 13,
        fontWeight: '500',
    },
    filterList: {
        gap: 8,
    },
    categoryBtn: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
    },
    categoryBtnText: {
        fontSize: 13,
    },
    exerciseCard: {
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        gap: 8,
    },
    exerciseName: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 4,
    },
    badgesRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flexWrap: 'wrap',
    },
    categoryBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    categoryText: {
        fontSize: 11,
        fontWeight: '700',
    },
    targetBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    targetText: {
        fontSize: 11,
    },
    thumbnailWrapper: {
        width: 60,
        height: 60,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#00E67635',
        backgroundColor: '#141414',
    },
    thumbnail: {
        width: '100%',
        height: '100%',
    },
    muscleText: {
        fontSize: 12,
        marginBottom: 10,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#FFFFFF08',
        paddingTop: 8,
    },
    equipmentInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    equipmentText: {
        fontSize: 12,
    },
    learnMoreRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    learnMoreText: {
        fontSize: 12,
        fontWeight: '600',
    },
    cardAddBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
    },
    cardAddBtnText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '700',
    },
    centerContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 40,
    },
    emptyTitle: {
        fontSize: 15,
        fontWeight: '700',
        marginTop: 10,
    },
    emptySub: {
        fontSize: 13,
        textAlign: 'center',
        marginTop: 4,
    },
    listContent: {
        paddingBottom: 20,
    },
    modalRoot: {
        flex: 1,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    modalHeaderTitle: {
        fontSize: 16,
        fontWeight: '700',
        maxWidth: '65%',
        textAlign: 'center',
    },
    mediaContainer: {
        width: '100%',
        aspectRatio: 4 / 3,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        backgroundColor: '#F6F7F8',
    },
    mediaImage: {
        width: '100%',
        height: '100%',
    },
    detailCard: {
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
    },
    detailTitle: {
        fontSize: 18,
        fontWeight: '800',
        marginBottom: 8,
    },
    sectionHeaderTitle: {
        fontSize: 15,
        fontWeight: '700',
    },
    stepRow: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'flex-start',
    },
    stepNumber: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 1,
    },
    stepNumberText: {
        fontSize: 11,
        fontWeight: '800',
    },
    stepText: {
        flex: 1,
        fontSize: 13,
        lineHeight: 19,
    },
    gifBadgeOverlay: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: '#000000B0',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#00E67650',
    },
    gifBadgeText: {
        color: '#00E676',
        fontSize: 11,
        fontWeight: '700',
    },
    selectCtaBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 14,
        gap: 8,
        marginTop: 8,
    },
    selectCtaBtnText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '800',
    },
});

