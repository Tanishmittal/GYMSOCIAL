import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/services/auth-context';
import { supabase } from '@/services/client';
import { ScreenHeader } from '@/widgets/headers';
import { useIsFocused } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSettingsPage } from './useSettingsPage';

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



export function PrivacyControlsPage() {
    const [tab, setTab] = React.useState<'Blocked' | 'Muted'>('Blocked');
    const { user } = useAuth();
    const { mutedUsers, muteError, mutedUsersLoading, unmuting, loadMutedUsers, unmute } = useSettingsPage();
    const accent = useThemeColor({}, 'accent');
    const secondary = useThemeColor({}, 'secondary');
    const border = useThemeColor({}, 'border');
    const backgroundColor = useThemeColor({ light: '#FFFFFF' }, 'background');

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <View style={[styles.screen, { backgroundColor }]}>
            <ScreenHeader title="Blocked & muted users" leftAction="back" />
            <View style={[styles.tabs, { borderBottomColor: border }]}>
                {(['Blocked', 'Muted'] as const).map(label => (
                    <Pressable key={label} accessibilityRole="tab"
                        accessibilityState={{ selected: tab === label }}
                        onPress={() => setTab(label)}
                        style={[styles.tab, tab === label && { borderBottomColor: accent }]}>
                        <ThemedText style={[styles.tabLabel, { color: tab === label ? accent : secondary }]}>{label}</ThemedText>
                    </Pressable>
                ))}
            </View>
            <ScrollView contentContainerStyle={styles.content}>
                {tab === 'Blocked' ? (
                    user ? <BlockedUsers key={user.id} viewer={user.id} /> : null
                ) : (
                    <>
                        {mutedUsersLoading ? <ThemedText style={styles.settingsMessage}>Loading muted users…</ThemedText> : null}
                        {muteError ? <ThemedText type="link" accessibilityRole="button" style={styles.settingsMessage}
                            onPress={loadMutedUsers}>{muteError} Try again.</ThemedText> : null}
                        {!mutedUsersLoading && !muteError && mutedUsers.length === 0 ? (
                            <ThemedText style={styles.settingsMessage}>You haven’t muted anyone.</ThemedText>
                        ) : null}
                        {mutedUsers.map(({ muted_user_id, muted_profile }) => {
                            const name = muted_profile?.full_name || muted_profile?.username || 'GymSocial user';
                            return (
                                <TouchableOpacity key={muted_user_id} style={[styles.row, { borderBottomColor: border }]}
                                    accessibilityRole="button" accessibilityLabel={'Unmute ' + name}
                                    disabled={unmuting !== null} onPress={() => { void unmute(muted_user_id); }}>
                                    <ThemedText numberOfLines={1} style={{ flex: 1 }}>{name}</ThemedText>
                                    <ThemedText type="link">{unmuting === muted_user_id ? 'Unmuting…' : 'Unmute'}</ThemedText>
                                </TouchableOpacity>
                            );
                        })}
                    </>
                )}
            </ScrollView>
            </View>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    tabLabel: { fontSize: 15, fontWeight: '600' },
    content: { paddingBottom: 24 },
    settingsMessage: { marginHorizontal: 20, marginTop: 20, fontSize: 14 },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
});
