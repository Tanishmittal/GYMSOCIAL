import { PRIVACY_POLICY_URL } from '@/constants/config';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AuthService } from '@/services/auth.service';
import { supabase } from '@/services/client';
import { useState } from 'react';
import { Alert, Linking, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function SetupExit({ disabled }: { disabled?: boolean }) {
    const [busy, setBusy] = useState(false);
    const leave = async () => {
        setBusy(true);
        try {
            const { error } = await supabase.auth.signOut({ scope: 'local' });
            if (error) throw error;
        } catch {
            Alert.alert('Could not sign out', 'Check your connection and try again.');
        } finally {
            setBusy(false);
        }
    };
    return (
        <TouchableOpacity accessibilityRole="button" disabled={busy || disabled} onPress={leave} style={styles.link}>
            <ThemedText style={styles.linkText}>{busy ? 'Signing out…' : 'Sign out'}</ThemedText>
        </TouchableOpacity>
    );
}


export function PolicyLinks({ signup = false }: { signup?: boolean }) {
    const [page, show] = useState<'terms' | 'rules'>();
    return <>
        <ThemedText style={{ textAlign: 'center', fontSize: 13, lineHeight: 20 }}>
            {signup ? 'Before creating an account, review our ' : 'By tapping Complete Profile, you agree to our '}
            <ThemedText accessibilityRole="link" style={styles.linkText} onPress={() => show('terms')}>Terms</ThemedText>
            {' and '}
            <ThemedText accessibilityRole="link" style={styles.linkText} onPress={() => show('rules')}>Community Guidelines</ThemedText>
            {'. See our '}
            <ThemedText accessibilityRole="link" style={styles.linkText} onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => Alert.alert('Privacy Policy', PRIVACY_POLICY_URL))}>Privacy Policy</ThemedText>.
        </ThemedText>
        {page && <PolicyModal terms={page === 'terms'} close={() => show(undefined)} />}
    </>;
}

export function PolicyModal({ close, terms, userId, onAccepted }: { onAccepted?: () => void; close: () => void; terms?: boolean; userId?: string }) {
    const backgroundColor = useThemeColor({}, 'background');
    return <Modal visible animationType="slide" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor }}>
            <TouchableOpacity accessibilityRole="button" style={styles.link} onPress={close}><ThemedText style={styles.linkText}>Close</ThemedText></TouchableOpacity>
            {terms ? <ScrollView contentContainerStyle={styles.content}>
                <ThemedText type="title">GymSocial Terms of Use</ThemedText>
                <ThemedText>You must be at least 13 to use GymSocial. Provide accurate profile information and keep your account secure.</ThemedText>
                <ThemedText>Follow the Community Guidelines. Only share content you have permission to share. You allow GymSocial to store and display it according to your sharing settings.</ThemedText>
                <ThemedText>We may remove content or suspend accounts that violate these rules. You can delete your account in Settings.</ThemedText>
            </ScrollView> : <CommunityRules userId={userId} onAccepted={onAccepted ?? close} />}
        </SafeAreaView>
    </Modal>;
}

export function AgreementNotice({ userId, onAccepted }: { userId: string; onAccepted: () => void }) {
    const [open, show] = useState(false);
    return <SafeAreaView edges={['bottom']} style={{ backgroundColor: '#125BB8' }}>
        <TouchableOpacity accessibilityRole="button" style={{ padding: 12 }} onPress={() => show(true)}>
            <ThemedText style={styles.label}>Review and accept guidelines to post, edit or message</ThemedText>
        </TouchableOpacity>
        {open && <PolicyModal userId={userId} close={() => show(false)} onAccepted={onAccepted} />}
    </SafeAreaView>;
}

export function CommunityRules({ userId, onAccepted }: { userId?: string; onAccepted: () => void }) {
    const backgroundColor = useThemeColor({}, 'background');
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState(false);
    const accept = async () => {
        if (!userId || saving) return;
        setSaving(true);
        setFailed(false);
        try {
            await AuthService.acceptRules(userId);
            onAccepted();
        } catch {
            setFailed(true);
        } finally {
            setSaving(false);
        }
    };
    return (
        <View style={{ flex: 1, backgroundColor }}>
            <ScrollView contentContainerStyle={styles.content}>
                <ThemedText type="title" accessibilityRole="header">Community Guidelines</ThemedText>
                <ThemedText>These rules apply to profiles, posts, photos, stories, comments, messages and gym pages.</ThemedText>
                <ThemedText type="defaultSemiBold">Respect other people</ThemedText>
                <ThemedText>No harassment, threats, hate speech, bullying, impersonation, scams or spam.</ThemedText>
                <ThemedText type="defaultSemiBold">Share responsibly</ThemedText>
                <ThemedText>Only share content you have permission to use. Never share private information or photos of others without consent. Sexual content, exploitation of minors, graphic violence and promotion of illegal or dangerous activities are prohibited.</ThemedText>
                <ThemedText type="defaultSemiBold">Report problems</ThemedText>
                <ThemedText>Use Report on a post or profile, or block someone from their profile. Violations may lead to content removal or account suspension.</ThemedText>
                {userId && <>
                {failed && <ThemedText accessibilityRole="alert">Could not save your agreement. Check your connection and try again.</ThemedText>}
                <TouchableOpacity accessibilityRole="button" disabled={saving} style={styles.accept} onPress={accept}>
                    <ThemedText style={styles.label}>{saving ? 'Saving…' : 'I agree to the community rules'}</ThemedText>
                </TouchableOpacity>
                </>}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    content: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 },
    accept: { padding: 16, backgroundColor: '#125BB8', borderRadius: 14 },
    label: { color: 'white', fontWeight: '700', textAlign: 'center' },
    links: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
    link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
    linkText: { fontWeight: '600', textDecorationLine: 'underline' },
});
