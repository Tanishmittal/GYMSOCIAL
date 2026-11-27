import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { UserIdentity } from '@/elements/user-identity';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ProfileService } from '@/services/profile.service';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

export type StaffProfile = Awaited<ReturnType<typeof ProfileService.searchUsers>>['data'][number];

interface StaffProfilePickerProps {
    role: string;
    linkedIds: ReadonlySet<string>;
    onLink: (profile: StaffProfile) => Promise<void>;
    onAddName: (name: string) => Promise<void>;
}

export function StaffProfilePicker({ role, linkedIds, onLink, onAddName }: StaffProfilePickerProps) {
    const [mode, setMode] = useState<'profile' | 'name'>('profile');
    const [input, setInput] = useState('');
    const [search, setSearch] = useState<{ query: string; profiles: StaffProfile[]; failed: boolean } | null>(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const saveLock = useRef(false);
    const hasRole = Boolean(role.trim());
    const query = input.replace(/[^\p{L}\p{N}_. -]/gu, '').trim();
    const result = search?.query === query ? search : null;
    const primary = useThemeColor({}, 'primary');
    const background = useThemeColor({}, 'background');
    const secondary = useThemeColor({}, 'secondary');
    const border = useThemeColor({}, 'border');
    const badge = useThemeColor({}, 'badgeBg');

    useEffect(() => {
        if (mode !== 'profile' || query.length < 2) return;
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const { data, error } = await ProfileService.searchUsers(query, undefined, 5);
                if (active) setSearch({ query, profiles: data, failed: Boolean(error) });
            } catch {
                if (active) setSearch({ query, profiles: [], failed: true });
            }
        }, 250);
        return () => { active = false; clearTimeout(timer); };
    }, [mode, query]);

    const save = async (action: () => Promise<void>) => {
        if (saveLock.current || !hasRole) return;
        saveLock.current = true;
        setSaving(true);
        setSaveError(false);
        try {
            await action();
            setInput('');
            setSearch(null);
        } catch {
            setSaveError(true);
        } finally {
            saveLock.current = false;
            setSaving(false);
        }
    };

    return (
        <View style={styles.section}>
            <ThemedText accessibilityRole="header" style={styles.heading}>Add staff</ThemedText>
            <View style={[styles.modeRow, { backgroundColor: badge }]}>
                {(['profile', 'name'] as const).map(option => (
                    <Pressable key={option} accessibilityRole="tab" accessibilityState={{ selected: mode === option }}
                        disabled={saving} style={[styles.modeButton, { backgroundColor: mode === option ? primary : 'transparent' }]}
                        onPress={() => {
                            if (mode === option) return;
                            setMode(option);
                            setInput('');
                            setSearch(null);
                            setSaveError(false);
                        }}>
                        <ThemedText style={[styles.actionLabel, { color: mode === option ? background : primary }]}>
                            {option === 'profile' ? 'Link a profile' : 'Add by name'}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>
            <ThemedText style={[styles.hint, { color: secondary }]}>
                {mode === 'profile' ? 'Choose an existing GymSocial account.' : 'Use this when the staff member does not have a GymSocial account.'}
            </ThemedText>
            {!hasRole && <ThemedText style={[styles.hint, { color: secondary }]}>Enter a custom role before adding staff.</ThemedText>}
            <View style={[styles.search, { backgroundColor: badge, borderColor: border }]}>
                <IconSymbol name={mode === 'profile' ? 'search' : 'person.fill'} size={18} color={secondary} />
                <TextInput accessibilityLabel={mode === 'profile' ? 'Search for a staff profile' : 'Staff member name'}
                    autoCapitalize={mode === 'profile' ? 'none' : 'words'}
                    placeholder={mode === 'profile' ? 'Search name or username' : 'Full name'} placeholderTextColor={secondary}
                    value={input} editable={!saving} style={[styles.input, { color: primary }]}
                    onChangeText={value => { setInput(value); setSaveError(false); }} />
                {(saving || (mode === 'profile' && query.length >= 2 && !result)) && <ActivityIndicator size="small" color={primary} />}
            </View>
            {mode === 'profile' && query.length >= 2 && result && (
                result.failed ? <ThemedText accessibilityRole="alert">Could not search profiles.</ThemedText>
                    : result.profiles.length === 0 ? <ThemedText style={{ color: secondary }}>No matching profiles.</ThemedText>
                        : result.profiles.map(profile => {
                            const linked = linkedIds.has(profile.id);
                            const name = profile.full_name || profile.username || 'Member';
                            return (
                                <Pressable key={profile.id} accessibilityRole="button" disabled={saving || !hasRole}
                                    accessibilityLabel={linked ? `Update role for ${name}` : `Link ${name}`}
                                    style={[styles.result, { borderColor: border, opacity: hasRole ? 1 : 0.5 }]} onPress={() => save(() => onLink(profile))}>
                                    <UserIdentity user={{ id: profile.id, name, avatar: profile.avatar_url ?? undefined }}
                                        size={36} disablePress subtitle={profile.username ? `@${profile.username}` : undefined}
                                        rightAction={<ThemedText style={styles.actionLabel}>{linked ? 'Update role' : 'Link'}</ThemedText>} />
                                </Pressable>
                            );
                        })
            )}
            {mode === 'name' && (
                <Pressable accessibilityRole="button" disabled={saving || !input.trim() || !hasRole}
                    style={[styles.manual, { backgroundColor: primary, opacity: saving || !input.trim() || !hasRole ? 0.5 : 1 }]}
                    onPress={() => save(() => onAddName(input.trim()))}>
                    <ThemedText style={[styles.actionLabel, { color: background }]}>{hasRole ? `Add as ${role}` : 'Add staff'}</ThemedText>
                </Pressable>
            )}
            {saveError && <ThemedText accessibilityRole="alert">Could not save this staff member. Try again.</ThemedText>}
        </View>
    );
}

const styles = StyleSheet.create({
    section: { gap: 8 },
    heading: { fontSize: 14, fontWeight: '700' },
    modeRow: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: 12 },
    modeButton: { flex: 1, minHeight: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
    hint: { fontSize: 12, lineHeight: 17 },
    search: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
    input: { flex: 1, minWidth: 0, paddingVertical: 8, fontSize: 14 },
    result: { minHeight: 52, justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
    manual: { minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 12 },
    actionLabel: { fontSize: 13, fontWeight: '700' },
});
