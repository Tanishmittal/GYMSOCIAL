import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { formatPlanPrice } from '@/utils/membership';
import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { formatTimeAgo } from '@/utils/date';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { OwnerMemberDashboard } from './owner-member-dashboard';
import { StaffProfilePicker, type StaffProfile } from './staff-profile-picker';

const PRESET_ROLES = ['Coach', 'Head Coach', 'Trainer', 'Personal Trainer', 'Physio', 'Nutritionist', 'Manager', 'Owner'];
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PeopleTabProps {
    ownerId?: string | null;
    subscribersOnly?: boolean;
    gymId: string;
    isOwner: boolean;
    isActiveSubscriber?: boolean;
    initialTrainers: any[];
    members: any[];
    pendingRequests: any[];
    plans?: any[];
    onRefreshMembers?: () => Promise<void>;
    onApproveRequest: (id: string) => Promise<void>;
    onRejectRequest: (id: string) => Promise<void>;
    onRemoveMember: (id: string) => Promise<void>;
}

function createCustomTrainerId() {
    return `custom-trainer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function TeamCard({ name, avatar, role, uid }: { name: string; avatar?: string; role: string; uid?: string }) {
    const router = useRouter();
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const isLinked = !!uid;
    return (
        <TouchableOpacity
            style={styles.personItem}
            activeOpacity={isLinked ? 0.7 : 1}
            disabled={!isLinked}
            accessibilityRole={isLinked ? 'link' : undefined}
            accessibilityLabel={isLinked ? `Open GymSocial profile for ${name}` : undefined}
            onPress={() => {
                if (isLinked) {
                    router.push({
                        pathname: '/user/[id]' as any,
                        params: { id: uid },
                    });
                }
            }}
        >
            <View style={styles.staffAvatar}>
                <Avatar name={name} uri={avatar} size={54} />
                {isLinked && (
                    <View style={[styles.staffProfileLink, { backgroundColor: badgeBg, borderColor: cardBg }]}>
                        <IconSymbol name="link" size={12} color={primaryColor} />
                    </View>
                )}
            </View>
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
}

function GymOwner({ id }: { id: string }) {
    const [profile, setProfile] = useState<Awaited<ReturnType<typeof GymService.getOwnerProfile>>>();
    const [attempt, retry] = useState(0);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        let active = true;
        GymService.getOwnerProfile(id).then(value => {
            if (active) setProfile(value);
        }).catch(() => {
            if (active) setFailed(true);
        });
        return () => { active = false; };
    }, [id, attempt]);

    if (failed) return (
        <TouchableOpacity style={styles.personItem} accessibilityRole="button" onPress={() => { setFailed(false); retry(n => n + 1); }}>
            <ThemedText type="link">Retry owner</ThemedText>
        </TouchableOpacity>
    );
    if (!profile) return profile === null ? null : <View style={styles.personItem}><ThemedText>Loading…</ThemedText></View>;
    const name = profile.full_name?.trim() || profile.username || 'Gym owner';
    return <TeamCard name={name} avatar={profile.avatar_url ?? undefined} role="Owner" uid={id} />;
}

export function PeopleTab({
    ownerId,
    subscribersOnly = false,
    gymId,
    isOwner,
    isActiveSubscriber = false,
    initialTrainers,
    members,
    pendingRequests,
    plans = [],
    onRefreshMembers,
    onApproveRequest,
    onRejectRequest,
    onRemoveMember,
}: PeopleTabProps) {
    const [trainers, setTrainers] = useState<any[]>(initialTrainers || []);
    const [selectedRole, setSelectedRole] = useState('Coach');
    const [customRole, setCustomRole] = useState('');
    const roleInput = selectedRole === 'custom' ? customRole.trim() : selectedRole;
    const [showTrainerModal, setShowTrainerModal] = useState(false);
    const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(null);
    const [removingMember, setRemovingMember] = useState(false);
    const [removeFailed, setRemoveFailed] = useState(false);
    const removeLock = useRef(false);
    const closeRemoveMember = () => {
        if (!removeLock.current) setRemoveTarget(null);
    };
    const confirmRemoveMember = async () => {
        if (!isOwner || !removeTarget || removeLock.current) return;
        removeLock.current = true;
        setRemovingMember(true);
        setRemoveFailed(false);
        try {
            await onRemoveMember(removeTarget.id);
            setRemoveTarget(null);
        } catch {
            setRemoveFailed(true);
        } finally {
            removeLock.current = false;
            setRemovingMember(false);
        }
    };
    const [pendingDecision, setPendingDecision] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null);
    const [decisionError, setDecisionError] = useState<string | null>(null);
    const decisionLock = useRef(false);
    const decideRequest = async (id: string, action: 'approve' | 'reject') => {
        if (decisionLock.current) return;
        decisionLock.current = true;
        setPendingDecision({ id, action });
        setDecisionError(null);
        try {
            await (action === 'approve' ? onApproveRequest(id) : onRejectRequest(id));
        } catch {
            setDecisionError(id);
        } finally {
            decisionLock.current = false;
            setPendingDecision(null);
        }
    };

    // Stay in sync when the parent refreshes gym data (e.g. after editing)
    const [previousTrainers, setPreviousTrainers] = useState(initialTrainers);
    if (previousTrainers !== initialTrainers) {
        setPreviousTrainers(initialTrainers);
        setTrainers(initialTrainers || []);
    }

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const textColor = useThemeColor({}, 'text');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const errorColor = '#FF453A';
    const router = useRouter();

    const triggerHaptic = (type: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(type).catch(() => { });
        }
    };

    const trainerName = (t: any) => (typeof t === 'string' ? t : t.name || 'Trainer');
    const trainerAvatar = (t: any) => (typeof t === 'string' ? undefined : t.avatar || t.avatar_url);
    const trainerUserId = (t: any) => (typeof t === 'string' ? undefined : t.userId || t.id);
    const trainerRole = (t: any) => (typeof t === 'string' ? 'Coach' : t.role || t.specialty || 'Coach');
    const staffSaveLock = useRef(false);
    const saveStaff = async (next: any[]) => {
        if (staffSaveLock.current) throw new Error('Staff update already in progress.');
        staffSaveLock.current = true;
        try {
            const { error } = await GymService.updateConfig(gymId, { trainers: next });
            if (error) throw error;
            setTrainers(next);
        } finally {
            staffSaveLock.current = false;
        }
    };

    // Add coach from registered GYMSOCIAL user
    const addRegisteredUserCoach = async (user: StaffProfile) => {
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
        await saveStaff(next);
    };

    // Add custom coach (text only)
    const addCustomTrainer = async (name: string) => {
        if (!name) return;
        triggerHaptic();
        const customObj = {
            id: createCustomTrainerId(),
            name,
            role: roleInput.trim() || 'Coach',
            avatar: undefined,
        };
        const next = [...trainers, customObj];
        await saveStaff(next);
    };

    const removeTrainer = async (trainerItem: any, index?: number) => {
        triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
        const targetId = typeof trainerItem === 'string' ? trainerItem : (trainerItem.id || trainerUserId(trainerItem));
        const next = trainers.filter((t, idx) => {
            if (targetId && (t.id === targetId || trainerUserId(t) === targetId)) return false;
            if (index !== undefined && idx === index) return false;
            return true;
        });
        try {
            await saveStaff(next);
        } catch {
            Alert.alert('Error', 'Failed to remove staff member.');
        }
    };

    return (
        <View style={styles.tabContent}>
            <View style={{ gap: 20 }}>
                {/* 1. PENDING REQUESTS (OWNER ONLY) */}
                {GYM_SUBSCRIPTIONS_ENABLED && isOwner && pendingRequests.length > 0 && (
                    <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
                        <View style={styles.headerRow}>
                            <View style={styles.titleWithIcon}>
                                <ThemedText accessibilityRole="header" style={styles.categoryTitle}>Subscription requests</ThemedText>
                                <ThemedText style={[styles.requestCount, { backgroundColor: badgeBg }]}>{pendingRequests.length}</ThemedText>
                            </View>
                        </View>
                        <View style={{ gap: 10 }}>
                            {pendingRequests.map(req => (
                                <View
                                    key={req.id}
                                    style={[
                                        styles.requestCard,
                                        { backgroundColor, borderColor: border },
                                    ]}
                                >
                                    <UserIdentity
                                        layout="row"
                                        size={42}
                                        user={{
                                            id: req.user?.id,
                                            name: req.user?.full_name || 'Member',
                                            avatar: req.user?.avatar_url,
                                        }}
                                        subtitle={[
                                            req.plan_name ? `Plan: ${req.plan_name} · ${formatPlanPrice(req.plan_price, req.plan_currency, req.plan_period)}` : null,
                                            req.updated_at || req.created_at ? formatTimeAgo(req.updated_at || req.created_at) : null,
                                        ].filter(Boolean).join(' • ') || undefined}
                                    />
                                    {decisionError === req.id && (
                                        <ThemedText accessibilityRole="alert" style={{ color: secondaryText }}>Could not update this request. Try again.</ThemedText>
                                    )}
                                    <View style={styles.requestActions}>
                                        <TouchableOpacity accessibilityRole="button" disabled={Boolean(pendingDecision)}
                                            onPress={() => decideRequest(req.id, 'reject')}
                                            style={[styles.requestButton, { borderColor: border }]}>
                                            <ThemedText style={styles.requestButtonLabel}>{pendingDecision?.id === req.id && pendingDecision?.action === 'reject' ? 'Declining…' : 'Decline'}</ThemedText>
                                        </TouchableOpacity>
                                        <TouchableOpacity accessibilityRole="button" disabled={Boolean(pendingDecision)}
                                            onPress={() => decideRequest(req.id, 'approve')}
                                            style={[styles.requestButton, { backgroundColor: primaryColor, borderColor: primaryColor }]}>
                                            <ThemedText style={[styles.requestButtonLabel, { color: backgroundColor }]}>{pendingDecision?.id === req.id && pendingDecision?.action === 'approve' ? 'Approving…' : 'Approve'}</ThemedText>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* 2. TRAINERS & COACHES */}
                {!subscribersOnly && (
                <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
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

                    {(ownerId || trainers.length > 0) && (
                        <View style={styles.peopleGrid}>
                            {ownerId && <GymOwner key={ownerId} id={ownerId} />}
                            {trainers.map((t: any, i: number) => {
                                const name = trainerName(t);
                                const avatar = trainerAvatar(t);
                                const uid = trainerUserId(t);
                                const role = trainerRole(t);
                                const isLinked = !!uid && typeof uid === 'string' && UUID_REGEX.test(uid);

                                return (
                                    <TeamCard key={t.id || uid || `${name}-${i}`} name={name} avatar={avatar} role={role} uid={isLinked ? uid : undefined} />
                                );
                            })}
                        </View>
                    )}
                    {trainers.length === 0 && (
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

                )}

                {/* 3. MEMBERS MANAGEMENT (OWNER) OR SUBSCRIBER-ONLY ROSTER */}
                {GYM_SUBSCRIPTIONS_ENABLED && isOwner ? (
                    <OwnerMemberDashboard
                        gymId={gymId}
                        members={members}
                        plans={plans}
                        onRefreshMembers={onRefreshMembers || (async () => {})}
                        onRemoveMember={(id, name) => {
                            setRemoveFailed(false);
                            setRemoveTarget({ id, name });
                        }}
                    />
                ) : GYM_SUBSCRIPTIONS_ENABLED && isActiveSubscriber ? (
                <View style={[styles.sectionCard, { backgroundColor: cardBg }]}>
                    <View style={styles.headerRow}>
                        <View style={styles.titleWithIcon}>
                            <IconSymbol name="figure.run" size={16} color={primaryColor} />
                            <ThemedText style={styles.categoryTitle}>
                                Subscribers ({members.length})
                            </ThemedText>
                        </View>
                    </View>

                    {members.length > 0 ? (
                        <View style={styles.peopleGrid}>
                            {members.map((m: any) => (
                                <View key={m.id} style={styles.personItem}>
                                    <TouchableOpacity
                                        style={styles.memberIdentity}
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
                                            Subscriber
                                        </ThemedText>
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                            No subscribers yet.
                        </ThemedText>
                    )}
                </View>
                ) : null}
            </View>

            {GYM_SUBSCRIPTIONS_ENABLED && isOwner && removeTarget && (
                <Modal transparent animationType="fade" visible onRequestClose={closeRemoveMember}>
                    <View style={styles.modalOverlay}>
                        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={closeRemoveMember} />
                        <View style={[styles.removeDialog, { backgroundColor: cardBg }]} accessibilityViewIsModal>
                            <ThemedText accessibilityRole="header" style={styles.modalTitle}>Remove {removeTarget.name}?</ThemedText>
                            <ThemedText style={{ color: secondaryText }}>Their gym subscription ends immediately. They can request to subscribe again.</ThemedText>
                            {removeFailed && <ThemedText accessibilityRole="alert" style={{ color: errorColor }}>Could not remove this subscriber. Try again.</ThemedText>}
                            <View style={styles.requestActions}>
                                <Pressable accessibilityRole="button" disabled={removingMember} onPress={closeRemoveMember}
                                    style={[styles.requestButton, { borderColor: border }]}>
                                    <ThemedText style={styles.requestButtonLabel}>Cancel</ThemedText>
                                </Pressable>
                                <Pressable accessibilityRole="button" disabled={removingMember} onPress={confirmRemoveMember}
                                    style={[styles.requestButton, { backgroundColor: '#B42318', borderColor: '#B42318' }]}>
                                    <ThemedText style={[styles.requestButtonLabel, { color: '#fff' }]}>{removingMember ? 'Removing…' : 'Remove'}</ThemedText>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </Modal>
            )}

            {/* MODAL: MANAGE COACHES & LINK USERS */}
            {isOwner && showTrainerModal && (
                <Modal visible={showTrainerModal} transparent animationType="fade" onRequestClose={() => setShowTrainerModal(false)}>
                    <KeyboardAvoidingView
                        style={styles.modalOverlay}
                        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
                    >
                        <Pressable style={StyleSheet.absoluteFill} accessible={false} onPress={() => setShowTrainerModal(false)} />
                        <View
                            style={[styles.modalCard, { backgroundColor: cardBg, borderColor: border }]}
                            accessibilityViewIsModal
                        >
                            <View style={styles.modalHeaderRow}>
                                <ThemedText style={styles.modalTitle}>Manage Coaches & Staff</ThemedText>
                                <TouchableOpacity onPress={() => setShowTrainerModal(false)}>
                                    <IconSymbol name="xmark" size={18} color={secondaryText} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView
                                style={styles.staffModalScroll}
                                keyboardShouldPersistTaps="handled"
                                contentContainerStyle={styles.staffModalContent}
                            >
                                {/* Role / Title Selector */}
                                <ThemedText accessibilityRole="header" style={styles.suggestLabel}>Role on this gym profile</ThemedText>
                                <View style={styles.roleChipRow}>
                                    {[...PRESET_ROLES, 'custom'].map(role => {
                                        const isSelected = selectedRole === role;
                                        const isCustom = role === 'custom';
                                        return (
                                            <TouchableOpacity
                                                key={role}
                                                accessibilityRole="button"
                                                accessibilityState={{ selected: isSelected }}
                                                onPress={() => setSelectedRole(role)}
                                                style={[
                                                    styles.roleChip,
                                                    isCustom && styles.customRoleChip,
                                                    {
                                                        backgroundColor: isCustom || !isSelected ? 'transparent' : primaryColor,
                                                        borderColor: isSelected || isCustom ? primaryColor : border,
                                                    },
                                                ]}
                                            >
                                                {isCustom && <IconSymbol name={isSelected ? 'checkmark' : 'plus'} size={14} color={primaryColor} />}
                                                <ThemedText
                                                    style={[
                                                        styles.roleChipText,
                                                        { color: isCustom ? primaryColor : isSelected ? backgroundColor : secondaryText },
                                                    ]}
                                                >
                                                    {isCustom ? 'Custom role' : role}
                                                </ThemedText>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                {selectedRole === 'custom' && (
                                    <View style={[styles.roleInputRow, { borderColor: border, backgroundColor: 'rgba(0,0,0,0.04)' }]}>
                                        <TextInput
                                            style={[styles.roleCustomInput, { color: textColor }]}
                                            accessibilityLabel="Staff role"
                                            placeholder="Custom role, e.g. Boxing Coach"
                                            placeholderTextColor={secondaryText}
                                            value={customRole}
                                            onChangeText={setCustomRole}
                                            maxLength={60}
                                        />
                                    </View>
                                )}

                                <StaffProfilePicker
                                    role={roleInput}
                                    linkedIds={new Set(trainers.map(trainerUserId).filter(Boolean))}
                                    onLink={addRegisteredUserCoach}
                                    onAddName={addCustomTrainer}
                                />

                                {/* Current Staff List */}
                                <View style={[styles.staffRosterHeader, { borderColor: border }]}>
                                    <ThemedText accessibilityRole="header" style={styles.suggestLabel}>Current staff ({trainers.length})</ThemedText>
                                </View>
                                {trainers.length === 0 && <ThemedText style={{ color: secondaryText }}>No staff added yet.</ThemedText>}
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
                                                                    Linked profile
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
                        </View>
                    </KeyboardAvoidingView>
                </Modal>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    staffAvatar: { marginBottom: 6 },
    staffProfileLink: {
        position: 'absolute',
        right: -3,
        bottom: -2,
        width: 21,
        height: 21,
        borderRadius: 11,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    memberIdentity: { alignItems: 'center', width: '100%' },
    memberMenu: { minWidth: 44, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
    removeDialog: { width: '100%', maxWidth: 420, padding: 20, borderRadius: 20, gap: 14 },
    tabContent: {
        paddingTop: 12,
        minHeight: 250,
    },
    sectionCard: {
        borderRadius: 20,
        paddingVertical: 18,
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
        paddingVertical: 14,
        paddingHorizontal: 10,
        borderRadius: 16,
        borderWidth: 1,
        gap: 12,
    },
    requestCount: {
        fontSize: 12,
        fontWeight: '700',
        paddingHorizontal: 8,
        borderRadius: 10,
        overflow: 'hidden',
    },
    requestActions: {
        flexDirection: 'row',
        gap: 8,
    },
    requestButton: {
        flex: 1,
        minHeight: 44,
        paddingHorizontal: 8,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    requestButtonLabel: {
        fontSize: 14,
        fontWeight: '700',
    },
    roleChipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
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
    customRoleChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderStyle: 'dashed',
        borderRadius: 10,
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
    suggestLabel: {
        fontSize: 11,
        fontWeight: '800',
        textTransform: 'uppercase',
        opacity: 0.6,
        marginTop: 6,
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
        height: '88%',
        maxHeight: 680,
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
    staffModalContent: {
        gap: 8,
        paddingBottom: 4,
    },
    staffModalScroll: {
        flex: 1,
        minHeight: 0,
    },
    staffRosterHeader: {
        borderTopWidth: StyleSheet.hairlineWidth,
        marginTop: 6,
        paddingTop: 10,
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

