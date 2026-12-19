import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { supabase } from '@/services/client';
import { PostActionMenu } from '@/widgets/feed/post-action-menu';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, TouchableOpacity, View } from 'react-native';

const reasons = ['Harassment or bullying', 'Spam or scam', 'Impersonation', 'Sexual or violent content', 'Child safety concern', 'Other abuse'];

export function useUserSafety(viewer: string | undefined, target: string, name: string) {
    const color = useThemeColor({}, 'text');
    const key = viewer && target && viewer !== target ? viewer + ':' + target : '';
    const [status, setStatus] = useState<{ key: string; blocked: boolean | null }>();
    const [busy, setBusy] = useState(false);
    const [reporting, setReporting] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const focused = useIsFocused();
    useEffect(() => {
        if (!key || !focused) return;
        let active = true;
        async function check() {
            try {
                const { data, error } = await supabase.rpc('blocked_with', { other_id: target });
                if (error || typeof data !== 'boolean') throw error;
                if (active) setStatus({ key, blocked: data });
            } catch {
                if (active) setStatus({ key, blocked: null });
            }
        }
        void check();
        return () => { active = false; };
    }, [key, target, attempt, focused]);

    const submit = async (reason?: string) => {
        if (!key || busy) return;
        setBusy(true);
        try {
            if (reason) {
                const { error } = await supabase.from('reports').insert({
                    reporter_id: viewer, target_type: 'profile', target_id: target, reason,
                });
                if (error) throw error;
                Alert.alert('Report submitted', 'Thank you for letting us know.');
            } else {
                const { error } = await supabase.from('user_blocks').insert({ blocker_id: viewer, blocked_id: target });
                if (error && error.code !== '23505') throw error;
                setStatus({ key, blocked: true });
                Alert.alert('User blocked', 'You can unblock them in Settings.');
            }
        } catch {
            Alert.alert(reason ? 'Could not submit report' : 'Could not block user', 'Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const blocked = status?.key === key ? status.blocked : undefined;
    const open = () => Alert.alert(name, undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Report user', onPress: () => setReporting(true) },
        ...(blocked === false ? [{
            text: 'Block user', style: 'destructive' as const,
            onPress: () => Alert.alert('Block ' + name + '?',
                'You will unfollow each other. Neither of you can message the other or see each other’s posts and stories.',
                [{ text: 'Cancel', style: 'cancel' }, { text: 'Block', style: 'destructive', onPress: () => void submit() }]),
        }] : []),
    ]);
    const menu = key ? (
        <>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="User safety options"
                disabled={busy} onPress={open} style={{ padding: 11 }}>
                {busy ? <ActivityIndicator /> : <IconSymbol name="ellipsis" size={22} color={color} />}
            </TouchableOpacity>
            <PostActionMenu isVisible={reporting} onClose={() => setReporting(false)}
                actions={reasons.map(reason => ({
                    label: reason, icon: 'flag.fill',
                    onPress: () => Alert.alert('Report ' + name + '?', reason, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Report', onPress: () => void submit(reason) },
                    ]),
                }))} />
        </>
    ) : null;
    const notice = key && (!focused || blocked !== false) ? (
        <View style={{ padding: 32, alignItems: 'center' }}>
            {blocked ? <ThemedText>Contact is unavailable while a block is in place.</ThemedText>
                : blocked === null ? (
                    <ThemedText type="link" accessibilityRole="button" onPress={() => setAttempt(n => n + 1)}>
                        Could not check block status. Retry
                    </ThemedText>
                ) : <ActivityIndicator />}
        </View>
    ) : null;
    return { menu, notice };
}
