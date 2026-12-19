import { PRIVACY_POLICY_URL } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { supabase } from '@/services/client';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useIsFocused, useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSettingsPage } from './useSettingsPage';

const SettingRow = ({ icon, label, onPress }: { icon: React.ComponentProps<typeof IconSymbol>['name']; label: string; onPress: () => void }) => {
    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    return (
        <TouchableOpacity
            style={[styles.row, { borderBottomColor: borderColor }]}
            onPress={onPress}
            accessibilityRole="button"
        >
            <View style={styles.rowLeft}>
                <View style={[styles.iconContainer, { backgroundColor: cardColor }]}>
                    <IconSymbol name={icon} size={22} color={primaryColor} />
                </View>
                <ThemedText style={styles.label}>{label}</ThemedText>
            </View>
            <IconSymbol name="chevron.right" size={20} color={secondaryText} />
        </TouchableOpacity>
    );
};

const SectionHeader = ({ title }: { title: string }) => {
    const secondaryText = useThemeColor({}, 'secondary');
    return (
        <ThemedText style={[styles.sectionHeader, { color: secondaryText }]}>{title}</ThemedText>
    );
};

function BlockedUsers({ viewer }: { viewer: string }) {
    const [rows, setRows] = React.useState<{ id: string; name: string }[]>();
    const [failed, setFailed] = React.useState(false);
    const [attempt, setAttempt] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const borderBottomColor = useThemeColor({}, 'border');
    const focused = useIsFocused();
    React.useEffect(() => {
        if (!focused) return;
        let active = true;
        async function load() {
            setFailed(false);
            try {
                const { data, error } = await supabase.from('user_blocks')
                    .select('blocked_id, profile:profiles!user_blocks_blocked_id_fkey(full_name, username)')
                    .eq('blocker_id', viewer).order('created_at', { ascending: false })
                    .overrideTypes<{ blocked_id: string; profile: { full_name: string | null; username: string | null } | null }[], { merge: false }>();
                if (error) throw error;
                if (active) setRows(data.map(({ blocked_id, profile }) => ({
                    id: blocked_id, name: profile?.username ? '@' + profile.username : profile?.full_name || 'GymSocial user',
                })));
            } catch {
                if (active) setFailed(true);
            }
        }
        void load();
        return () => { active = false; };
    }, [viewer, attempt, focused]);
    const unblock = async (id: string) => {
        setBusy(true);
        try {
            const { error } = await supabase.from('user_blocks').delete().eq('blocker_id', viewer).eq('blocked_id', id);
            if (error) throw error;
            setRows(previous => previous?.filter(row => row.id !== id));
        } catch {
            Alert.alert('Could not unblock user', 'Please try again.');
        } finally {
            setBusy(false);
        }
    };
    if (failed) return <ThemedText type="link" style={styles.settingsMessage} accessibilityRole="button"
        onPress={() => setAttempt(n => n + 1)}>Could not load blocked users. Retry</ThemedText>;
    if (!rows?.length) return <ThemedText style={styles.settingsMessage}>
        {rows ? 'You haven’t blocked anyone.' : 'Loading blocked users…'}
    </ThemedText>;
    return rows.map(({ id, name }) => (
        <TouchableOpacity key={id} style={[styles.row, { borderBottomColor }]} disabled={busy}
            accessibilityLabel={'Unblock ' + name} accessibilityRole="button"
            onPress={() => Alert.alert('Unblock ' + name + '?', 'Previous follows will stay removed.', [
                { text: 'Cancel', style: 'cancel' }, { text: 'Unblock', onPress: () => void unblock(id) },
            ])}>
            <ThemedText numberOfLines={1} style={{ flex: 1 }}>{name}</ThemedText>
            <ThemedText type="link">Unblock</ThemedText>
        </TouchableOpacity>
    ));
}

export function SettingsPage() {
    const router = useRouter();
    const { signOut, user } = useAuth();
    const [signingOut, setSigningOut] = React.useState(false);
    const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);
    const [deletingAccount, setDeletingAccount] = React.useState(false);
    const [deleteError, setDeleteError] = React.useState('');

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            const { error } = await signOut();
            if (error) throw error;
        } catch {
            Alert.alert('Could not log out', 'Check your connection and try again.');
        } finally {
            setSigningOut(false);
        }
    };

    const handleConfirmDeleteAccount = async () => {
        if (deletingAccount) return;
        setDeletingAccount(true);
        setDeleteError('');
        try {
            const { scheduledDeletionAt, error } = await AuthService.requestAccountDeletion();
            if (error) {
                setDeleteError(
                    error instanceof Error
                        ? error.message
                        : 'Could not schedule account deletion. Please try again.'
                );
                return;
            }
            setDeleteModalVisible(false);
            const formattedDate = scheduledDeletionAt
                ? new Date(scheduledDeletionAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                })
                : '1 month from today';
            Alert.alert(
                'Account Deactivated',
                `Your profile and posts are now hidden. You can log back in anytime before ${formattedDate} to reactivate your account.`
            );
            await signOut();
        } catch {
            setDeleteError('Could not schedule account deletion. Please try again.');
        } finally {
            setDeletingAccount(false);
        }
    };
    const { mutedUsers, muteError, mutedUsersLoading, unmuting, loadMutedUsers, unmute } = useSettingsPage();

    const primaryColor = useThemeColor({}, 'primary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* Manual Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={[styles.headerIcon, { borderColor }]}
                        onPress={() => router.back()}
                    >
                        <IconSymbol name="chevron.left" size={24} color={primaryColor} />
                    </TouchableOpacity>
                    <ThemedText type="title" style={styles.headerTitle}>Settings</ThemedText>
                    <View style={{ width: 40 }} />
                </View>

                <SectionHeader title="ACCOUNT" />
                <SettingRow
                    icon="person.fill"
                    label="Personal Information"
                    onPress={() => router.push('/edit-profile')}
                />
                <SettingRow
                    icon="creditcard.fill"
                    label="My Gym Memberships"
                    onPress={() => router.push('/my-memberships' as any)}
                />
                <SettingRow
                    icon="shield.fill"
                    label="Privacy Policy"
                    onPress={() => { void Linking.openURL(PRIVACY_POLICY_URL); }}
                />

                <SectionHeader title="BLOCKED USERS" />
                {user && <BlockedUsers key={user.id} viewer={user.id} />}
                <SectionHeader title="MUTED USERS" />
                {mutedUsersLoading ? <ThemedText style={styles.settingsMessage}>Loading muted users…</ThemedText> : null}
                {muteError ? (
                    <ThemedText type="link" accessibilityRole="button" style={styles.settingsMessage} onPress={loadMutedUsers}>{muteError} Try again.</ThemedText>
                ) : null}
                {!mutedUsersLoading && !muteError && mutedUsers.length === 0 ? (
                    <ThemedText style={styles.settingsMessage}>You haven’t muted anyone.</ThemedText>
                ) : null}
                {mutedUsers.map(({ muted_user_id, muted_profile }) => {
                    const name = muted_profile?.full_name || muted_profile?.username || 'GymSocial user';
                    return (
                        <TouchableOpacity key={muted_user_id} style={[styles.row, { borderBottomColor: borderColor }]}
                            accessibilityRole="button" accessibilityLabel={`Unmute ${name}`}
                            disabled={unmuting !== null} onPress={() => { void unmute(muted_user_id); }}>
                            <ThemedText>{name}</ThemedText>
                            <ThemedText type="link">{unmuting === muted_user_id ? 'Unmuting…' : 'Unmute'}</ThemedText>
                        </TouchableOpacity>
                    );
                })}

                <SectionHeader title="SUPPORT" />
                <SettingRow
                    icon="questionmark.circle.fill"
                    label="Contact Support"
                    onPress={() => { void Linking.openURL('mailto:support@gymsocial.in'); }}
                />
                <SettingRow
                    icon="trash.fill"
                    label="Delete Account"
                    onPress={() => {
                        setDeleteError('');
                        setDeleteModalVisible(true);
                    }}
                />

                <TouchableOpacity style={styles.logoutButton} disabled={signingOut} onPress={handleSignOut}>
                    <ThemedText style={styles.logoutText}>Log Out</ThemedText>
                </TouchableOpacity>

                <View style={styles.footer}>
                    <ThemedText style={[styles.version, { color: secondaryText }]}>Version {Constants.expoConfig?.version}</ThemedText>
                </View>
            </ScrollView>

            <Modal
                visible={deleteModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    if (!deletingAccount) setDeleteModalVisible(false);
                }}
            >
                <View style={styles.modalBackdrop}>
                    <View style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]}>
                        <ThemedText type="title" style={styles.modalTitle}>Delete Account?</ThemedText>
                        <ThemedText style={[styles.modalBody, { color: secondaryText }]}>
                            Your profile, posts, stories, and comments will be hidden right away and permanently deleted after 1 month.
                        </ThemedText>
                        <ThemedText style={[styles.modalBody, { color: secondaryText }]}>
                            Changed your mind? Log back in anytime within 1 month to reactivate your account.
                        </ThemedText>

                        {deleteError ? (
                            <ThemedText style={styles.modalError}>{deleteError}</ThemedText>
                        ) : null}

                        <TouchableOpacity
                            style={[styles.modalDeleteButton, deletingAccount && { opacity: 0.7 }]}
                            accessibilityRole="button"
                            disabled={deletingAccount}
                            onPress={() => { void handleConfirmDeleteAccount(); }}
                        >
                            {deletingAccount ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <ThemedText style={styles.modalDeleteText}>Delete Account</ThemedText>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.modalCancelButton, { borderColor }]}
                            accessibilityRole="button"
                            disabled={deletingAccount}
                            onPress={() => setDeleteModalVisible(false)}
                        >
                            <ThemedText style={styles.modalCancelText}>Cancel</ThemedText>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </AppShell >
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 20,
        marginBottom: 10,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '900',
    },
    headerIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '700',
        paddingHorizontal: 20,
        marginTop: 12,
        marginBottom: 8,
        letterSpacing: 0.5,
    },
    settingsMessage: {
        marginHorizontal: 20,
        marginVertical: 8,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderBottomWidth: 1,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
    },
    logoutButton: {
        marginTop: 40,
        paddingVertical: 16,
        alignItems: 'center',
    },
    logoutText: {
        color: '#F04438',
        fontWeight: 'bold',
        fontSize: 16,
    },
    footer: {
        alignItems: 'center',
        marginTop: 20,
    },
    version: {
        fontSize: 12,
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        paddingHorizontal: 24,
    },
    modalCard: {
        borderRadius: 20,
        borderWidth: 1,
        padding: 24,
        gap: 12,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '800',
        textAlign: 'center',
    },
    modalBody: {
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
    },
    modalError: {
        color: '#F04438',
        fontSize: 13,
        textAlign: 'center',
    },
    modalDeleteButton: {
        minHeight: 48,
        borderRadius: 12,
        backgroundColor: '#F04438',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    modalDeleteText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 15,
    },
    modalCancelButton: {
        minHeight: 44,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalCancelText: {
        fontWeight: '600',
        fontSize: 15,
    },
});
