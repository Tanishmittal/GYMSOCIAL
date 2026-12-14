import { AMENITIES_LIST, EQUIPMENT_LIST } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { PhotoGallery } from '@/widgets/gym-profile/photo-gallery';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
    Alert,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface FacilitiesTabProps {
    gymId: string;
    isOwner: boolean;
    initialAmenities: any[];
    initialEquipment: string[];
    gallery?: string[];
    onAddPhoto?: () => void;
}

export function FacilitiesTab({
    gymId,
    isOwner,
    initialAmenities,
    initialEquipment,
    gallery = [],
    onAddPhoto,
}: FacilitiesTabProps) {
    const [amenities, setAmenities] = useState<any[]>(initialAmenities || []);
    const [equipment, setEquipment] = useState<string[]>(initialEquipment || []);

    // Stay in sync when the parent refreshes gym data (e.g. after editing)
    const [previousFacilities, setPreviousFacilities] = useState({ initialAmenities, initialEquipment });
    if (previousFacilities.initialAmenities !== initialAmenities || previousFacilities.initialEquipment !== initialEquipment) {
        setPreviousFacilities({ initialAmenities, initialEquipment });
        setAmenities(initialAmenities || []);
        setEquipment(initialEquipment || []);
    }

    const [showAmenitiesModal, setShowAmenitiesModal] = useState(false);
    const [showEquipmentModal, setShowEquipmentModal] = useState(false);

    const [amenityInput, setAmenityInput] = useState('');
    const [equipmentInput, setEquipmentInput] = useState('');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => {});
        }
    };

    // Amenities
    const handleAddAmenity = async (nameToAdd?: string) => {
        const value = (nameToAdd || amenityInput).trim();
        if (!value) return;
        const exists = amenities.some(
            (a: any) => (typeof a === 'string' ? a : a.name).trim().toLowerCase() === value.toLowerCase()
        );
        if (exists) {
            setAmenityInput('');
            return;
        }
        triggerHaptic();
        const { data: created, error } = await GymService.addAmenity(gymId, value);
        if (error) {
            Alert.alert('Error', 'Failed to add amenity.');
            return;
        }
        if (created) {
            setAmenities(prev => [...prev, created]);
        }
        setAmenityInput('');
    };

    const handleRemoveAmenity = async (id: string) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        const { error } = await GymService.removeAmenity(id);
        if (error) {
            Alert.alert('Error', 'Failed to remove amenity.');
            return;
        }
        setAmenities(prev => prev.filter(a => a.id !== id));
    };

    // Equipment
    const handleAddEquipment = async (nameToAdd?: string) => {
        const value = (nameToAdd || equipmentInput).trim();
        if (!value) return;
        const exists = equipment.some(e => e.trim().toLowerCase() === value.toLowerCase());
        if (exists) {
            setEquipmentInput('');
            return;
        }
        triggerHaptic();
        const next = [...equipment, value];
        const { error } = await GymService.updateConfig(gymId, { equipment: next });
        if (error) {
            Alert.alert('Error', 'Failed to update equipment list.');
            return;
        }
        setEquipment(next);
        setEquipmentInput('');
    };

    const handleRemoveEquipment = async (name: string) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        const next = equipment.filter(e => e !== name);
        const { error } = await GymService.updateConfig(gymId, { equipment: next });
        if (error) {
            Alert.alert('Error', 'Failed to remove equipment.');
            return;
        }
        setEquipment(next);
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 16 }}>
                {/* 1. AMENITIES SECTION */}
                <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
                    <View style={styles.headerRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="sparkles" size={16} color={primaryColor} />
                            <ThemedText style={styles.categoryTitle}>
                                Amenities & Perks ({amenities.length})
                            </ThemedText>
                        </View>
                        {isOwner && (
                            <TouchableOpacity
                                onPress={() => setShowAmenitiesModal(true)}
                                style={[styles.actionPill, { backgroundColor: primaryColor + '15' }]}
                            >
                                <IconSymbol name="pencil" size={12} color={primaryColor} />
                                <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                                    Manage
                                </ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>

                    {amenities.length > 0 ? (
                        <View style={styles.pillGrid}>
                            {amenities.map((a: any, i: number) => {
                                const name = typeof a === 'string' ? a : a.name;
                                return (
                                    <View
                                        key={a.id || i}
                                        style={[
                                            styles.pill,
                                            {
                                                backgroundColor: 'rgba(255,255,255,0.04)',
                                                borderColor: border,
                                            },
                                        ]}
                                    >
                                        <IconSymbol name="checkmark.circle.fill" size={13} color={primaryColor} />
                                        <ThemedText style={styles.pillText}>{name}</ThemedText>
                                    </View>
                                );
                            })}
                        </View>
                    ) : (
                        <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                            No amenities listed yet.
                        </ThemedText>
                    )}
                </View>

                {/* 2. EQUIPMENT SECTION */}
                <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
                    <View style={styles.headerRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="dumbbell.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.categoryTitle}>
                                Equipment & Gear ({equipment.length})
                            </ThemedText>
                        </View>
                        {isOwner && (
                            <TouchableOpacity
                                onPress={() => setShowEquipmentModal(true)}
                                style={[styles.actionPill, { backgroundColor: primaryColor + '15' }]}
                            >
                                <IconSymbol name="pencil" size={12} color={primaryColor} />
                                <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                                    Manage
                                </ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>

                    {equipment.length > 0 ? (
                        <View style={styles.pillGrid}>
                            {equipment.map((e: string, i: number) => (
                                <View
                                    key={i}
                                    style={[
                                        styles.pill,
                                        {
                                            backgroundColor: 'rgba(255,255,255,0.04)',
                                            borderColor: border,
                                        },
                                    ]}
                                >
                                    <IconSymbol name="dumbbell.fill" size={12} color={secondaryText} />
                                    <ThemedText style={styles.pillText}>{e}</ThemedText>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                            No equipment items listed yet.
                        </ThemedText>
                    )}
                </View>

                {/* 3. FACILITY GALLERY */}
                <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
                    <PhotoGallery
                        images={gallery}
                        isOwner={isOwner}
                        onAddPhoto={onAddPhoto}
                    />
                </View>
            </View>

            {/* MODAL 1: MANAGE AMENITIES */}
            {isOwner && showAmenitiesModal && (
                <Modal visible={showAmenitiesModal} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowAmenitiesModal(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
                            <View style={styles.modalHeaderRow}>
                                <ThemedText style={styles.modalTitle}>Manage Amenities</ThemedText>
                                <TouchableOpacity onPress={() => setShowAmenitiesModal(false)}>
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            </View>

                            <View style={[styles.addRow, { borderColor: border, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Type custom amenity (e.g. Sauna)..."
                                    placeholderTextColor={secondaryText}
                                    value={amenityInput}
                                    onChangeText={setAmenityInput}
                                    onSubmitEditing={() => handleAddAmenity()}
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity
                                    onPress={() => handleAddAmenity()}
                                    style={[styles.addBtn, { backgroundColor: primaryColor }]}
                                >
                                    <IconSymbol name="plus" size={16} color={backgroundColor} />
                                </TouchableOpacity>
                            </View>

                            <ThemedText style={styles.suggestLabel}>Current Amenities ({amenities.length})</ThemedText>
                            <ScrollView style={{ maxHeight: 150 }} showsVerticalScrollIndicator={false}>
                                <View style={styles.pillGrid}>
                                    {amenities.map((a: any, i: number) => {
                                        const name = typeof a === 'string' ? a : a.name;
                                        return (
                                            <View
                                                key={a.id || i}
                                                style={[
                                                    styles.pill,
                                                    { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: border },
                                                ]}
                                            >
                                                <ThemedText style={styles.pillText}>{name}</ThemedText>
                                                <TouchableOpacity
                                                    onPress={() => handleRemoveAmenity(a.id)}
                                                    style={styles.deleteBadge}
                                                >
                                                    <IconSymbol name="xmark" size={10} color="#FFF" />
                                                </TouchableOpacity>
                                            </View>
                                        );
                                    })}
                                </View>
                            </ScrollView>

                            <ThemedText style={styles.suggestLabel}>Quick Add Suggestions</ThemedText>
                            <ScrollView style={{ maxHeight: 120 }} showsVerticalScrollIndicator={false}>
                                <View style={styles.suggestRow}>
                                    {AMENITIES_LIST.filter(
                                        x => !amenities.some((a: any) => (typeof a === 'string' ? a : a.name).trim().toLowerCase() === x.trim().toLowerCase())
                                    ).map(item => (
                                        <TouchableOpacity
                                            key={item}
                                            onPress={() => handleAddAmenity(item)}
                                            style={[styles.suggestChip, { borderColor: border }]}
                                        >
                                            <IconSymbol name="plus" size={10} color={secondaryText} />
                                            <ThemedText style={{ color: secondaryText, fontSize: 12 }}>{item}</ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </ScrollView>
                        </Pressable>
                    </Pressable>
                </Modal>
            )}

            {/* MODAL 2: MANAGE EQUIPMENT */}
            {isOwner && showEquipmentModal && (
                <Modal visible={showEquipmentModal} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowEquipmentModal(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
                            <View style={styles.modalHeaderRow}>
                                <ThemedText style={styles.modalTitle}>Manage Equipment</ThemedText>
                                <TouchableOpacity onPress={() => setShowEquipmentModal(false)}>
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            </View>

                            <View style={[styles.addRow, { borderColor: border, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Type custom equipment..."
                                    placeholderTextColor={secondaryText}
                                    value={equipmentInput}
                                    onChangeText={setEquipmentInput}
                                    onSubmitEditing={() => handleAddEquipment()}
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity
                                    onPress={() => handleAddEquipment()}
                                    style={[styles.addBtn, { backgroundColor: primaryColor }]}
                                >
                                    <IconSymbol name="plus" size={16} color={backgroundColor} />
                                </TouchableOpacity>
                            </View>

                            <ThemedText style={styles.suggestLabel}>Current Equipment ({equipment.length})</ThemedText>
                            <ScrollView style={{ maxHeight: 150 }} showsVerticalScrollIndicator={false}>
                                <View style={styles.pillGrid}>
                                    {equipment.map((e: string, i: number) => (
                                        <View
                                            key={i}
                                            style={[
                                                styles.pill,
                                                { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: border },
                                            ]}
                                        >
                                            <ThemedText style={styles.pillText}>{e}</ThemedText>
                                            <TouchableOpacity
                                                onPress={() => handleRemoveEquipment(e)}
                                                style={styles.deleteBadge}
                                            >
                                                <IconSymbol name="xmark" size={10} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                </View>
                            </ScrollView>

                            <ThemedText style={styles.suggestLabel}>Quick Add Suggestions</ThemedText>
                            <ScrollView style={{ maxHeight: 120 }} showsVerticalScrollIndicator={false}>
                                <View style={styles.suggestRow}>
                                    {EQUIPMENT_LIST.filter(
                                        x => !equipment.some(e => e.trim().toLowerCase() === x.trim().toLowerCase())
                                    ).map(item => (
                                        <TouchableOpacity
                                            key={item}
                                            onPress={() => handleAddEquipment(item)}
                                            style={[styles.suggestChip, { borderColor: border }]}
                                        >
                                            <IconSymbol name="plus" size={10} color={secondaryText} />
                                            <ThemedText style={{ color: secondaryText, fontSize: 12 }}>{item}</ThemedText>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </ScrollView>
                        </Pressable>
                    </Pressable>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingBottom: 32,
    },
    sectionCard: {
        borderRadius: 20,
        paddingVertical: 18,
        gap: 14,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    titleWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    categoryTitle: {
        fontSize: 15.5,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    actionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
    },
    actionPillText: {
        fontSize: 11.5,
        fontWeight: '800',
    },
    pillGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 14,
        borderWidth: 1,
    },
    pillText: {
        fontSize: 13,
        fontWeight: '700',
    },
    emptyNote: {
        fontSize: 13,
        fontStyle: 'italic',
    },
    deleteBadge: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#FF453A',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 4,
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
        gap: 14,
    },
    modalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    addRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 8,
        height: 46,
    },
    addInput: {
        flex: 1,
        fontSize: 14,
        paddingHorizontal: 8,
    },
    addBtn: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    suggestLabel: {
        fontSize: 12,
        fontWeight: '700',
        marginTop: 4,
    },
    suggestRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        paddingVertical: 4,
    },
    suggestChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        borderWidth: 1,
    },
});

