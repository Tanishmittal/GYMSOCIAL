import { PolicyModal } from '../auth/CommunityRules';
import { PushSettings } from '@/components/PushNotifications';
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
import { useRouter } from 'expo-router';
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
import { ScreenHeader } from '@/widgets/headers';
import { settingsRowStyles } from '@/components/settings-row-styles';

const SettingRow = ({ icon, label, onPress, destructive = false }: { icon: React.ComponentProps<typeof IconSymbol>['name']; label: string; onPress: () => void; destructive?: boolean }) => {
    const primaryColor = useThemeColor({}, 'secondary');
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    return (
        <TouchableOpacity
            style={[settingsRowStyles.row, { borderBottomColor: borderColor }]}
            onPress={onPress}
            accessibilityRole="button"
        >
            <View style={settingsRowStyles.rowLeft}>
                <View style={[settingsRowStyles.iconContainer, { backgroundColor: cardColor }]}>
                    <IconSymbol name={icon} size={18} color={destructive ? '#D92D20' : primaryColor} />
                </View>
                <ThemedText style={[settingsRowStyles.label, destructive && { color: '#D92D20' }]}>{label}</ThemedText>
            </View>
            <IconSymbol name="chevron.right" size={15} color={secondaryText} />
        </TouchableOpacity>
    );
};

const SectionHeader = ({ title }: { title: string }) => {
    const secondaryText = useThemeColor({}, 'secondary');
    return (
        <ThemedText style={[styles.sectionHeader, { color: secondaryText }]}>{title}</ThemedText>
    );
};

export function SettingsPage() {
    const [guidelines, showGuidelines] = React.useState(false);
    const router = useRouter();
    const { signOut } = useAuth();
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
            await AuthService.deleteMyAccount();
            setDeleteModalVisible(false);
            const signedOut = await supabase.auth.signOut({ scope: 'local' }).catch(() => ({ error: true }));
            Alert.alert('Account deleted', signedOut.error
                ? 'Your account was deleted. Please log out to clear this session.'
                : 'Your account has been permanently deleted.');
        } catch {
            setDeleteError('Could not confirm deletion. Check your connection and try again.');
        } finally {
            setDeletingAccount(false);
        }
    };

    const cardColor = useThemeColor({}, 'card');
    const backgroundColor = useThemeColor({ light: '#FFFFFF' }, 'background');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScrollView style={{ flex: 1, backgroundColor }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <ScreenHeader title="Settings" leftAction="back" />

                <SectionHeader title="ACCOUNT" />
                <PushSettings />
                <SettingRow
                    icon="person.fill"
                    label="Personal Information"
                    onPress={() => router.push('/edit-profile')}
                />
                <SettingRow
                    icon="shield.fill"
                    label="Privacy Policy"
                    onPress={() => { void Linking.openURL(PRIVACY_POLICY_URL); }}
                />

                <SettingRow icon="shield.fill" label="Community Guidelines" onPress={() => showGuidelines(true)} />
                {guidelines && <PolicyModal close={() => showGuidelines(false)} />}
                <SettingRow
                    icon="person.fill"
                    label="Blocked & muted users"
                    onPress={() => router.push('/privacy-controls')}
                />

                <SectionHeader title="SUPPORT" />
                <SettingRow
                    icon="questionmark.circle.fill"
                    label="Contact Support"
                    onPress={() => { void Linking.openURL('mailto:support@gymsocial.in'); }}
                />
                <SettingRow
                    icon="trash.fill"
                    label="Delete Account"
                    destructive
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
                            Your account, messages, posts and fitness history will be permanently deleted now. You cannot undo this.
                        </ThemedText>
                        <ThemedText style={[styles.modalBody, { color: secondaryText }]}>
                            Any gyms you own will also be deleted, including all associated records. Uploaded files are removed separately.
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
                                <ThemedText style={styles.modalDeleteText}>Permanently Delete Account</ThemedText>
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
        width: '100%',
        paddingBottom: 40,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '600',
        paddingHorizontal: 20,
        marginTop: 24,
        marginBottom: 8,
        letterSpacing: 0.8,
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
