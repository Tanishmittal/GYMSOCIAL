import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

interface PeopleTabProps {
    gymId: string;
    isOwner: boolean;
    owner?: { name?: string; avatar?: string };
    initialTrainers: any[];
    members: any[];
    pendingRequests: any[];
    onApproveRequest: (id: string) => void;
    onRejectRequest: (id: string) => void;
    onRemoveMember: (id: string) => void;
}

export function PeopleTab({
    gymId,
    isOwner,
    owner,
    initialTrainers,
    members,
    pendingRequests,
    onApproveRequest,
    onRejectRequest,
    onRemoveMember,
}: PeopleTabProps) {
    const [trainers, setTrainers] = useState<any[]>(initialTrainers || []);
    const [trainerInput, setTrainerInput] = useState('');

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#F04438';
    const router = useRouter();

    const trainerName = (t: any) => (typeof t === 'string' ? t : (t.name || 'Trainer'));
    const trainerAvatar = (t: any) => (typeof t === 'string' ? undefined : t.avatar);

    const addTrainer = async () => {
        if (!trainerInput.trim()) return;
        const next = [...trainers, trainerInput.trim()];
        const { error } = await GymService.updateConfig(gymId, { trainers: next });
        if (!error) setTrainers(next);
        setTrainerInput('');
    };

    const removeTrainer = async (name: string) => {
        const next = trainers.filter(t => trainerName(t) !== name);
        const { error } = await GymService.updateConfig(gymId, { trainers: next });
        if (!error) setTrainers(next);
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 24 }}>
                {/* Pending Requests (Owner Only) */}
                {isOwner && pendingRequests.length > 0 && (
                    <View>
                        <ThemedText style={[styles.categoryTitle, { color: accentColor }]}>
                            Pending Requests ({pendingRequests.length})
                        </ThemedText>
                        <View style={{ gap: 12 }}>
                            {pendingRequests.map(req => (
                                <View key={req.id} style={[styles.requestCard, { backgroundColor: cardBg, borderColor: border }]}>
                                    <View style={styles.requestInfo}>
                                        <Avatar uri={req.user?.avatar_url} size={40} />
                                        <View>
                                            <ThemedText style={styles.requestName}>{req.user?.full_name || 'User'}</ThemedText>
                                            <ThemedText style={styles.requestMeta}>Wants to join</ThemedText>
                                        </View>
                                    </View>
                                    <View style={styles.requestActions}>
                                        <TouchableOpacity
                                            onPress={() => onRejectRequest(req.id)}
                                            style={[styles.smallBtn, { borderColor: border }]}
                                        >
                                            <IconSymbol name="xmark" size={14} color={secondaryText} />
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            onPress={() => onApproveRequest(req.id)}
                                            style={[styles.smallBtn, { backgroundColor: primaryColor, borderColor: primaryColor }]}
                                        >
                                            <IconSymbol name="checkmark" size={14} color="#fff" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Owner */}
                <View>
                    <ThemedText style={styles.categoryTitle}>Owner</ThemedText>
                    <View style={styles.peopleGrid}>
                        <View style={{ alignItems: 'center', width: 70 }}>
                            <Avatar
                                uri={owner?.avatar}
                                size={50}
                                style={{ marginBottom: 8 }}
                            />
                            <ThemedText numberOfLines={1} style={styles.peopleName}>{owner?.name || 'Owner'}</ThemedText>
                        </View>
                    </View>
                </View>

                {/* Trainers */}
                <View>
                    <View style={styles.headerRow}>
                        <ThemedText style={styles.categoryTitle}>Trainers</ThemedText>
                        {isOwner && (
                            <TouchableOpacity onPress={() => setTrainerInput('')}>
                                <ThemedText style={{ color: primaryColor, fontSize: 12, fontWeight: '600' }}>Manage</ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>
                    {trainers.length > 0 ? (
                        <View style={styles.peopleGrid}>
                            {trainers.map((t: any, i: number) => (
                                <View key={i} style={{ alignItems: 'center', width: 70 }}>
                                    <Avatar
                                        uri={trainerAvatar(t)}
                                        size={50}
                                        style={{ marginBottom: 8 }}
                                    />
                                    <ThemedText numberOfLines={1} style={styles.peopleName}>{trainerName(t)}</ThemedText>
                                    {isOwner && (
                                        <TouchableOpacity onPress={() => removeTrainer(trainerName(t))} style={{ marginTop: 4 }}>
                                            <ThemedText style={{ color: errorColor, fontSize: 10 }}>Remove</ThemedText>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={{ color: secondaryText, fontSize: 13, marginLeft: 4 }}>No trainers listed.</ThemedText>
                    )}
                    {isOwner && (
                        <View style={{ marginTop: 8 }}>
                            <View style={[styles.addRow, { borderColor: border, backgroundColor: cardBg }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Add trainer name"
                                    placeholderTextColor={secondaryText}
                                    value={trainerInput}
                                    onChangeText={setTrainerInput}
                                    onSubmitEditing={addTrainer}
                                    blurOnSubmit={false}
                                />
                                <TouchableOpacity onPress={addTrainer} style={[styles.addBtn, { backgroundColor: primaryColor }]}>
                                    <IconSymbol name="plus" size={16} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                </View>

                {/* Active Members */}
                <View>
                    <ThemedText style={styles.categoryTitle}>Members ({members.length})</ThemedText>
                    {members.length > 0 ? (
                        <View style={styles.peopleGrid}>
                            {members.map((m: any) => (
                                <TouchableOpacity
                                    key={m.id}
                                    style={{ alignItems: 'center', width: 70 }}
                                    onPress={() => router.push({ pathname: '/user/[id]', params: { id: m.user?.id } })}
                                >
                                    <Avatar
                                        uri={m.user?.avatar_url}
                                        size={50}
                                        style={{ marginBottom: 8 }}
                                    />
                                    <ThemedText numberOfLines={1} style={styles.peopleName}>{m.user?.full_name || 'Member'}</ThemedText>
                                    {isOwner && (
                                        <TouchableOpacity
                                            onPress={() => onRemoveMember(m.id)}
                                            style={{ marginTop: 4 }}
                                        >
                                            <ThemedText style={{ color: errorColor, fontSize: 10 }}>Remove</ThemedText>
                                        </TouchableOpacity>
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    ) : (
                        <View style={[styles.emptyBox, { borderColor: border }]}>
                            <ThemedText style={{ color: secondaryText, fontSize: 13 }}>No members yet.</ThemedText>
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
    peopleName: { fontSize: 11, textAlign: 'center', fontWeight: '500' },
    peopleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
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
    requestCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    requestInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    requestName: {
        fontSize: 15,
        fontWeight: '600',
    },
    requestMeta: {
        fontSize: 12,
        color: '#667085',
    },
    requestActions: {
        flexDirection: 'row',
        gap: 8,
    },
    smallBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyBox: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderStyle: 'dashed',
        alignItems: 'center',
    },
});
