import { PRIVACY_POLICY_URL } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/services/auth-context';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    Alert,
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

export function SettingsPage() {
    const router = useRouter();
    const { signOut } = useAuth();
    const [signingOut, setSigningOut] = React.useState(false);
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
    const { mutedUsers, muteError, mutedUsersLoading, unmuting, loadMutedUsers, unmute } = useSettingsPage();

    const primaryColor = useThemeColor({}, 'primary');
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
                    icon="person.fill"
                    label="Request Account Deletion"
                    onPress={() => { void Linking.openURL('mailto:support@gymsocial.in?subject=GymSocial%20account%20deletion'); }}
                />

                <TouchableOpacity style={styles.logoutButton} disabled={signingOut} onPress={handleSignOut}>
                    <ThemedText style={styles.logoutText}>Log Out</ThemedText>
                </TouchableOpacity>

                <View style={styles.footer}>
                    <ThemedText style={[styles.version, { color: secondaryText }]}>Version {Constants.expoConfig?.version}</ThemedText>
                </View>
            </ScrollView>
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
    }
});
