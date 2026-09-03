import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { ProfileService } from '@/services/profile.service';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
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

const PRESET_ROLES = ['Coach', 'Head Coach', 'Trainer', 'Personal Trainer', 'Physio', 'Nutritionist', 'Manager', 'Owner'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PeopleTabProps {
    gymId: string;
    isOwner: boolean;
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
    initialTrainers,
    members,
    pendingRequests,
    onApproveRequest,
    onRejectRequest,
    onRemoveMember,
}: PeopleTabProps) {
    const [trainers, setTrainers] = useState<any[]>(initialTrainers || []);
    const [trainerInput, setTrainerInput] = useState('');
    const [roleInput, setRoleInput] = useState('Coach');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showTrainerModal, setShowTrainerModal] = useState(false);

    // Stay in sync when the parent refreshes gym data (e.g. after editing)
    useEffect(() => {
        setTrainers(initialTrainers || []);
    }, [initialTrainers]);

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const errorColor = '#FF453A';
    const router = useRouter();

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => {});
        }
    };

    const trainerName = (t: any) => (typeof t === 'string' ? t : t.name || 'Trainer');
    const trainerAvatar = (t: any) => (typeof t === 'string' ? undefined : t.avatar || t.avatar_url);
    const trainerUserId = (t: any) => (typeof t === 'string' ? undefined : t.userId || t.id);
    const trainerRole = (t: any) => (typeof t === 'string' ? 'Coach' : t.role || t.specialty || 'Coach');

    // Live search GYMSOCIAL profiles when typing
    useEffect(() => {
        const query = trainerInput.trim();
        if (query.length < 2) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearching(true);
            const { data } = await ProfileService.searchUsers(query, undefined, 5);
            setSearchResults(data || []);
            setIsSearching(false);
        }, 250);

        return () => clearTimeout(timer);
    }, [trainerInput]);

    // Add coach from registered GYMSOCIAL user
    const addRegisteredUserCoach = async (user: any) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        const coachObj = {
            id: `trainer-${user.id}`,
            userId: user.id,
            name: user.full_name || user.username || 'Trainer',
            role: roleInput.trim() || 'Coach',
            avatar: user.avatar_url,
            username: user.username,
        };

        const next = [...trainers.filter(t => trainerUserId(t) !== user.id && t.id !== coachObj.id), coachObj];
        const { error } = await GymService.updateConfig(gymId, { trainers: next });
        if (error) {
            Alert.alert('Error', 'Failed to link this profile as staff.');
            return;
        }
        setTrainers(next);
        setTrainerInput('');
        setSearchResults([]);
    };

    // Add custom coach (text only)
    const addCustomTrainer = async () => {
        const name = trainerInput.trim();
        if (!name) return;
        triggerHaptic();
        const customObj = {
            id: `custom-trainer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name,
            role: roleInput.trim() || 'Coach',
            avatar: undefined,
        };
        const next = [...trainers, customObj];
        const { error } = await GymService.updateConfig(gymId, { trainers: next });
        if (error) {
            Alert.alert('Error', 'Failed to add staff member.');
            return;
        }
        setTrainers(next);
        setTrainerInput('');
        setSearchResults([]);
    };

    const removeTrainer = async (trainerItem: any, index?: number) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        const targetId = typeof trainerItem === 'string' ? trainerItem : (trainerItem.id || trainerUserId(trainerItem));
        const next = trainers.filter((t, idx) => {
            if (targetId && (t.id === targetId || trainerUserId(t) === targetId)) return false;
            if (index !== undefined && idx === index) return false;
            return true;
        });
        const { error } = await GymService.updateConfig(gymId, { trainers: next });
        if (error) {
            Alert.alert('Error', 'Failed to remove staff member.');
            return;
        }
        setTrainers(next);
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 20 }}>
                {/* 1. PENDING REQUESTS (OWNER ONLY) */}
                {isOwner && pendingRequests.length > 0 && (
                    <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor: primaryColor }]}>
                        <View style={styles.headerRow}>
                            <View style={styles.titleWithIcon}>
                                <IconSymbol name="bell.fill" size={16} color={primaryColor} />
                                <ThemedText style={[styles.categoryTitle, { color: primaryColor }]}>
                                    Pending Requests ({pendingRequests.length})
                                </ThemedText>
                            </View>
                        </View>
                        <View style={{ gap: 10 }}>
                            {pendingRequests.map(req => (
                                <View
                                    key={req.id}
                                    style={[
                                        styles.requestCard,
                                        { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: border },
                                    ]}
                                >
                                    <UserIdentity
                                        layout="row"
                                        size={42}
                                        user={{
                                            id: req.user?.id,
                                            name: req.user?.full_name || 'Athlete',
                                            avatar: req.user?.avatar_url,
                                        }}
                                        subtitle={
                                            <ThemedText style={[styles.requestMeta, { color: secondaryText }]}>
                                                Requested to join this gym
                                            </ThemedText>
                                        }
                                        rightAction={
                                            <View style={styles.requestActions}>
                                                <TouchableOpacity
                                                    onPress={() => onRejectRequest(req.id)}
                                                    style={[styles.smallBtn, { borderColor: border }]}
                                                >
                                                    <IconSymbol name="xmark" size={13} color={secondaryText} />
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    onPress={() => onApproveRequest(req.id)}
                                                    style={[
                                                        styles.smallBtn,
                                                        { backgroundColor: primaryColor, borderColor: primaryColor },
                                                    ]}
                                                >
                                                    <IconSymbol name="checkmark" size={13} color={backgroundColor} />
                                                </TouchableOpacity>
                                            </View>
                                        }
                                        style={{ flex: 1 }}
                                    />
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* 2. TRAINERS & COACHES */}
                <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor: border }]}>
                    <View style={styles.headerRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="person.2.fill" size={16} color={primaryColor} />
                            <ThemedText style={styles.categoryTitle}>
                                Coaches & Staff ({trainers.length})
                            </ThemedText>
                        </View>
                        {isOwner && (
                            <TouchableOpacity
                                onPress={() => setShowTrainerModal(true)}
                                style={[styles.actionPill, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                            >
                                <IconSymbol name="pencil" size={12} color={primaryColor} />
                                <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                                    Manage
                                </ThemedText>
                            </TouchableOpacity>
                        )}
                    </View>

                    {trainers.length > 0 ? (
                        <View style={styles.peopleGrid}>
                        {trainers.map((t: any, i: number) => {
                            const name = trainerName(t);
                            const avatar = trainerAvatar(t);
                            const uid = trainerUserId(t);
                            const role = trainerRole(t);
                            const isLinked = !!uid && typeof uid === 'string' && UUID_REGEX.test(uid);

                            return (
                                <TouchableOpacity
                                    key={t.id || uid || `${name}-${i}`}
                                    style={styles.personItem}
                                    activeOpacity={isLinked ? 0.7 : 1}
                                        onPress={() => {
                                            if (isLinked) {
                                                router.push({
                                                    pathname: '/user/[id]' as any,
                                                    params: { id: uid },
                                                });
                                            }
                                        }}
                                    >
                                        <Avatar
                                            name={name}
                                            uri={avatar}
                                            size={54}
                                            isVerified={isLinked}
                                            style={{ marginBottom: 6 }}
                                        />
                                        <ThemedText numberOfLines={1} style={styles.peopleName}>
                                            {name}
                                        </ThemedText>
                                        <View style={[styles.roleBadge, { backgroundColor: 'rgba(255,94,58,0.12)' }]}>
                                            <ThemedText numberOfLines={1} style={[styles.roleBadgeText, { color: primaryColor }]}>
                                                {role}
                                            </ThemedText>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    ) : (
                        <View style={styles.emptyContainer}>
                            <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                                {isOwner ? 'No coaches or staff added yet. Add coaches to showcase your team.' : 'No coaches or trainers listed yet.'}
                            </ThemedText>
                            {isOwner && (
                                <TouchableOpacity
                                    onPress={() => setShowTrainerModal(true)}
                                    style={[styles.actionPill, { backgroundColor: primaryColor + '20', alignSelf: 'flex-start', marginTop: 10 }]}
                                >
                                    <IconSymbol name="plus" size={13} color={primaryColor} />
                                    <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                                        Add Coach / Staff
                                    </ThemedText>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                {/* 3. ACTIVE MEMBERS */}
                <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor: border }]}>
                    <View style={styles.headerRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="figure.run" size={16} color={primaryColor} />
                            <ThemedText style={styles.categoryTitle}>
                                Active Community ({members.length})
                            </ThemedText>
                        </View>
                    </View>

                    {members.length > 0 ? (
                        <View style={styles.peopleGrid}>
                            {members.map((m: any) => (
                                <TouchableOpacity
                                    key={m.id}
                                    style={styles.personItem}
                                    onPress={() =>
                                        router.push({
                                            pathname: '/user/[id]' as any,
                                            params: { id: m.user?.id },
                                        })
                                    }
                                >
                                    <Avatar
                                        name={m.user?.full_name || m.user?.username}
                                        uri={m.user?.avatar_url}
                                        size={54}
                                        isVerified={m.user?.is_verified}
                                        style={{ marginBottom: 6 }}
                                    />
                                    <ThemedText numberOfLines={1} style={styles.peopleName}>
                                        {m.user?.full_name || 'Athlete'}
                                    </ThemedText>
                                    <ThemedText style={[styles.peopleRole, { color: secondaryText }]}>
                                        Member
                                    </ThemedText>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                            {isOwner
                                ? 'No active members yet. When athletes request to join your gym, their pending requests will appear above for your approval.'
                                : 'No members have joined yet. Be the first to join!'}
                        </ThemedText>
                    )}
                </View>
            </View>

            {/* MODAL: MANAGE COACHES & LINK USERS */}
            {isOwner && showTrainerModal && (
                <Modal visible={showTrainerModal} transparent animationType="fade">
                    <Pressable
                        style={styles.modalOverlay}
                        onPress={() => setShowTrainerModal(false)}
                    >
                        <Pressable
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            onPress={e => e.stopPropagation()}
                        >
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
                                                        borderColor: isSelected ? primaryColor : border,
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

                            <View style={[styles.roleInputRow, { borderColor: border, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                <TextInput
                                    style={[styles.roleCustomInput, { color: textColor }]}
                                    placeholder="Or type custom role (e.g. Boxing Coach)..."
                                    placeholderTextColor={secondaryText}
                                    value={roleInput}
                                    onChangeText={setRoleInput}
                                />
                            </View>

                            {/* Search or Type Name Input */}
                            <ThemedText style={[styles.suggestLabel, { marginTop: 8 }]}>Staff Name or Account</ThemedText>
                            <View style={[styles.addRow, { borderColor: border, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                <TextInput
                                    style={[styles.addInput, { color: textColor }]}
                                    placeholder="Search by name, @username, or type custom..."
                                    placeholderTextColor={secondaryText}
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
                                <View style={[styles.suggestionsBox, { borderColor: border, backgroundColor: cardBg }]}>
                                    <ThemedText style={styles.suggestBoxLabel}>LINK AS {roleInput.toUpperCase() || 'STAFF'}:</ThemedText>
                                    {searchResults.map(user => (
                                        <TouchableOpacity
                                            key={user.id}
                                            style={[styles.suggestionItem, { borderBottomColor: 'rgba(255,255,255,0.06)' }]}
                                            onPress={() => addRegisteredUserCoach(user)}
                                        >
                                            <UserIdentity
                                                layout="row"
                                                size={34}
                                                user={{
                                                    id: user.id,
                                                    name: user.full_name || user.username,
                                                    username: user.username,
                                                    avatar: user.avatar_url,
                                                    isTrainer: user.is_trainer,
                                                }}
                                                disablePress
                                                rightAction={
                                                    <View style={[styles.linkBadge, { backgroundColor: 'rgba(255,94,58,0.15)' }]}>
                                                        <ThemedText style={[styles.linkBadgeText, { color: primaryColor }]}>
                                                            + Link
                                                        </ThemedText>
                                                    </View>
                                                }
                                                style={{ flex: 1 }}
                                            />
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            {/* Current Staff List */}
                            <ThemedText style={styles.suggestLabel}>Current Staff ({trainers.length})</ThemedText>
                            <ScrollView style={{ maxHeight: 160 }} showsVerticalScrollIndicator={false}>
                                <View style={{ gap: 8 }}>
                                    {trainers.map((t: any, i: number) => {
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
                                                    { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: border },
                                                ]}
                                            >
                                                <UserIdentity
                                                    layout="row"
                                                    size={36}
                                                    user={{
                                                        id: isLinked ? uid : undefined,
                                                        name: name,
                                                        avatar: avatar,
                                                        isVerified: isLinked,
                                                    }}
                                                    disablePress
                                                    subtitle={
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
                                                    }
                                                    rightAction={
                                                        <TouchableOpacity
                                                            onPress={() => removeTrainer(t, i)}
                                                            style={styles.removeStaffBtn}
                                                        >
                                                            <IconSymbol name="trash" size={14} color={errorColor} />
                                                        </TouchableOpacity>
                                                    }
                                                    style={{ flex: 1 }}
                                                />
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
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    tabContent: {
        paddingTop: 12,
        minHeight: 250,
    },
    sectionCard: {
        borderRadius: 20,
        borderWidth: 1,
        padding: 18,
        gap: 14,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
    },
    actionPillText: {
        fontSize: 12,
        fontWeight: '800',
    },
    peopleGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
    },
    personItem: {
        alignItems: 'center',
        width: 78,
    },
    peopleName: {
        fontSize: 12.5,
        fontWeight: '800',
        textAlign: 'center',
    },
    peopleRole: {
        fontSize: 11,
        textAlign: 'center',
        marginTop: 2,
    },
    roleBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
        marginTop: 4,
        maxWidth: 78,
    },
    roleBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        textAlign: 'center',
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
    emptyNote: {
        fontSize: 13,
        fontStyle: 'italic',
        marginTop: 2,
    },
    requestCard: {
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
    },
    requestMeta: {
        fontSize: 12,
        marginTop: 2,
    },
    requestActions: {
        flexDirection: 'row',
        gap: 8,
    },
    smallBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    roleChipRow: {
        flexDirection: 'row',
        gap: 6,
        paddingVertical: 2,
    },
    roleChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
    },
    roleChipText: {
        fontSize: 11.5,
        fontWeight: '800',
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
    suggestLabel: {
        fontSize: 11,
        fontWeight: '800',
        textTransform: 'uppercase',
        opacity: 0.6,
        marginTop: 6,
    },
    suggestionsBox: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 8,
        gap: 4,
    },
    suggestBoxLabel: {
        fontSize: 10,
        fontWeight: '800',
        opacity: 0.6,
        marginBottom: 4,
    },
    suggestionItem: {
        paddingVertical: 6,
        borderBottomWidth: 1,
    },
    linkBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    linkBadgeText: {
        fontSize: 11,
        fontWeight: '700',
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
        maxHeight: '88%',
        borderRadius: 24,
        borderWidth: 1,
        padding: 20,
        gap: 8,
    },
    modalHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    modalTitle: {
        fontSize: 17,
        fontWeight: '800',
    },
    staffListRow: {
        padding: 10,
        borderRadius: 12,
        borderWidth: 1,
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
    },
    modalDoneButton: {
        paddingVertical: 12,
        borderRadius: 22,
        alignItems: 'center',
        marginTop: 8,
    },
    modalDoneButtonText: {
        fontSize: 14,
        fontWeight: '800',
    },
    emptyContainer: {
        paddingVertical: 4,
    },
});

