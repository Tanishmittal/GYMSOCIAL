import { AMENITIES_LIST, EQUIPMENT_LIST } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface FacilitiesTabProps {
    gymId: string;
    isOwner: boolean;
    initialAmenities: any[];
    initialEquipment: string[];
    initialPlans: any[];
}

export function FacilitiesTab({
    gymId,
    isOwner,
    initialAmenities,
    initialEquipment,
    initialPlans,
}: FacilitiesTabProps) {
    const [amenities, setAmenities] = useState<any[]>(initialAmenities || []);
    const [equipment, setEquipment] = useState<string[]>(initialEquipment || []);
    const [plans, setPlans] = useState<any[]>(initialPlans || []);

    const [amenityInput, setAmenityInput] = useState('');
    const [equipmentInput, setEquipmentInput] = useState('');
    const [planForm, setPlanForm] = useState({ id: null as string | null, name: '', price: '', period: 'month' });
    const [showPlanForm, setShowPlanForm] = useState(false);

    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#F04438';

    // Amenities
    const handleAddAmenity = async () => {
        if (!amenityInput.trim()) return;
        const { data: created, error } = await GymService.addAmenity(gymId, amenityInput.trim());
        if (!error && created) setAmenities(prev => [...prev, created]);
        setAmenityInput('');
    };

    const handleRemoveAmenity = async (id: string) => {
        await GymService.removeAmenity(id);
        setAmenities(prev => prev.filter(a => a.id !== id));
    };

    // Equipment
    const handleAddEquipment = async () => {
        if (!equipmentInput.trim()) return;
        const next = [...equipment, equipmentInput.trim()];
        const { error } = await GymService.updateConfig(gymId, { equipment: next });
        if (!error) setEquipment(next);
        setEquipmentInput('');
    };

    const handleRemoveEquipment = async (name: string) => {
        const next = equipment.filter(e => e !== name);
        const { error } = await GymService.updateConfig(gymId, { equipment: next });
        if (!error) setEquipment(next);
    };

    // Plans
    const savePlan = async () => {
        if (!planForm.name || !planForm.price) return;
        const price = parseFloat(planForm.price.replace('$', '')) || 0;
        if (planForm.id) {
            const { error } = await GymService.updateGymPlan(planForm.id, { name: planForm.name, price, features: planForm.period });
            if (!error) {
                setPlans(prev => prev.map(p => p.id === planForm.id ? { ...p, name: planForm.name, price: `$${price}`, period: planForm.period } : p));
            }
        } else {
            const { data: created, error } = await GymService.addGymPlan(gymId, { name: planForm.name, price, features: planForm.period });
            if (!error && created) {
                setPlans(prev => [...prev, { id: created.id, title: created.name, price: `$${created.price}`, period: created.features || 'month' }]);
            }
        }
        setShowPlanForm(false);
        setPlanForm({ id: null, name: '', price: '', period: 'month' });
    };

    const deletePlan = async (id: string) => {
        await GymService.deleteGymPlan(id);
        setPlans(prev => prev.filter(p => p.id !== id));
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 24 }}>
                {/* Amenities */}
                <View>
                    <View style={styles.headerRow}>
                        <ThemedText style={styles.categoryTitle}>Amenities</ThemedText>
                        {isOwner && (
                            <TouchableOpacity onPress={() => setAmenityInput('')}>
                                <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Manage</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                    {amenities.length > 0 ? (
                        <View style={styles.pillGrid}>
                            {amenities.map((a: any, i: number) => (
                                <View key={a.id || i} style={[styles.pill, { backgroundColor: cardBg, borderColor: border }]}>
                                    <ThemedText style={styles.pillText}>{typeof a === 'string' ? a : a.name}</ThemedText>
                                    {isOwner && (
                                        <TouchableOpacity onPress={() => handleRemoveAmenity(a.id)} style={{ marginLeft: 4 }}>
                                            <IconSymbol name="xmark" size={12} color={errorColor} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No amenities listed.</ThemedText>
                    )}
                    {isOwner && (
                        <View style={{ marginTop: 8 }}>
                            <View style={[styles.addRow, { borderColor: border, backgroundColor: cardBg }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Add amenity (e.g. Sauna)"
                                    placeholderTextColor={secondaryText}
                                    value={amenityInput}
                                    onChangeText={setAmenityInput}
                                    onSubmitEditing={handleAddAmenity}
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity onPress={handleAddAmenity} style={[styles.addBtn, { backgroundColor: primaryColor }]}>
                                    <IconSymbol name="plus" size={16} color="#fff" />
                                </TouchableOpacity>
                            </View>
                            <View style={styles.suggestRow}>
                                {AMENITIES_LIST.filter(x => !amenities.some((a: any) => (typeof a === 'string' ? a : a.name) === x)).map(item => (
                                    <TouchableOpacity
                                        key={item}
                                        onPress={() => { setAmenityInput(item); handleAddAmenity(); }}
                                        style={[styles.suggestChip, { borderColor: border }]}
                                    >
                                        <ThemedText style={{ color: secondaryText, fontSize: 12 }}>{item}</ThemedText>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* Equipment */}
                <View>
                    <ThemedText style={styles.categoryTitle}>Equipment</ThemedText>
                    {equipment.length > 0 ? (
                        <View style={styles.pillGrid}>
                            {equipment.map((e: string, i: number) => (
                                <View key={i} style={[styles.pill, { backgroundColor: cardBg, borderColor: border }]}>
                                    <ThemedText style={styles.pillText}>{e}</ThemedText>
                                    {isOwner && (
                                        <TouchableOpacity onPress={() => handleRemoveEquipment(e)} style={{ marginLeft: 4 }}>
                                            <IconSymbol name="xmark" size={12} color={errorColor} />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No equipment listed.</ThemedText>
                    )}
                    {isOwner && (
                        <View style={{ marginTop: 8 }}>
                            <View style={[styles.addRow, { borderColor: border, backgroundColor: cardBg }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Add equipment (e.g. Squat Racks)"
                                    placeholderTextColor={secondaryText}
                                    value={equipmentInput}
                                    onChangeText={setEquipmentInput}
                                    onSubmitEditing={handleAddEquipment}
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity onPress={handleAddEquipment} style={[styles.addBtn, { backgroundColor: primaryColor }]}>
                                    <IconSymbol name="plus" size={16} color="#fff" />
                                </TouchableOpacity>
                            </View>
                            <View style={styles.suggestRow}>
                                {EQUIPMENT_LIST.filter(x => !equipment.includes(x)).map(item => (
                                    <TouchableOpacity
                                        key={item}
                                        onPress={() => { setEquipmentInput(item); handleAddEquipment(); }}
                                        style={[styles.suggestChip, { borderColor: border }]}
                                    >
                                        <ThemedText style={{ color: secondaryText, fontSize: 12 }}>{item}</ThemedText>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}
                </View>

                {/* Membership Plans */}
                <View>
                    <View style={styles.headerRow}>
                        <ThemedText style={styles.categoryTitle}>Membership Plans</ThemedText>
                        {isOwner && (
                            <TouchableOpacity onPress={() => { setPlanForm({ id: null, name: '', price: '', period: 'month' }); setShowPlanForm(true); }}>
                                <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Add Plan</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                    {plans.length > 0 ? (
                        <View style={{ gap: 8 }}>
                            {plans.map((p: any) => (
                                <View key={p.id || p.title} style={[styles.itemRow, { backgroundColor: cardBg, borderColor: border }]}>
                                    <View style={{ flex: 1 }}>
                                        <ThemedText style={{ fontWeight: '600', fontSize: 14 }}>{p.title || p.name || 'Plan'}</ThemedText>
                                        <ThemedText style={{ color: secondaryText, fontSize: 12, marginTop: 2 }}>{`${p.price} / ${p.period || 'month'}`}</ThemedText>
                                    </View>
                                    {isOwner && (
                                        <View style={{ flexDirection: 'row', gap: 12 }}>
                                            <TouchableOpacity onPress={() => { setPlanForm({ id: p.id, name: p.title || p.name || '', price: String(p.price).replace('$', ''), period: p.period || 'month' }); setShowPlanForm(true); }}>
                                                <IconSymbol name="pencil" size={16} color={primaryColor} />
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => deletePlan(p.id)}>
                                                <IconSymbol name="trash" size={16} color={errorColor} />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No plans yet.</ThemedText>
                    )}
                    {isOwner && showPlanForm && (
                        <View style={[styles.miniForm, { backgroundColor: cardBg, borderColor: border }]}>
                            <ThemedText style={styles.miniFormTitle}>{planForm.id ? 'Edit Plan' : 'Add Plan'}</ThemedText>
                            <TextInput
                                style={[styles.miniInput, { color: textColor, borderColor: border }]}
                                placeholder="Plan name"
                                placeholderTextColor={secondaryText}
                                value={planForm.name}
                                onChangeText={t => setPlanForm(prev => ({ ...prev, name: t }))}
                            />
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <TextInput
                                    style={[styles.miniInput, { flex: 1, color: textColor, borderColor: border }]}
                                    placeholder="Price"
                                    placeholderTextColor={secondaryText}
                                    keyboardType="numeric"
                                    value={planForm.price}
                                    onChangeText={t => setPlanForm(prev => ({ ...prev, price: t }))}
                                />
                                <TextInput
                                    style={[styles.miniInput, { flex: 1, color: textColor, borderColor: border }]}
                                    placeholder="Period (month/year)"
                                    placeholderTextColor={secondaryText}
                                    value={planForm.period}
                                    onChangeText={t => setPlanForm(prev => ({ ...prev, period: t }))}
                                />
                            </View>
                            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 12 }}>
                                <TouchableOpacity onPress={() => setShowPlanForm(false)}><ThemedText style={{ color: secondaryText }}>Cancel</ThemedText></TouchableOpacity>
                                <TouchableOpacity onPress={savePlan}><ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText></TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingTop: 24,
        minHeight: 250,
        marginHorizontal: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    categoryTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#667085',
    },
    pill: {
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    pillText: { fontSize: 13 },
    pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    addRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        overflow: 'hidden',
    },
    addInput: {
        flex: 1,
        paddingVertical: 10,
        paddingHorizontal: 12,
        fontSize: 14,
    },
    addBtn: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    suggestRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    suggestChip: {
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
    },
    miniForm: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        marginTop: 12,
        gap: 10,
    },
    miniFormTitle: {
        fontSize: 15,
        fontWeight: '700',
        marginBottom: 4,
    },
    miniInput: {
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
    },
});
