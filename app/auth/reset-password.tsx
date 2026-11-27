import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AuthService } from '@/services/auth.service';
import { getFriendlyErrorMessage } from '@/utils/error-handler';
import { getAppShareUrl } from '@/utils/share';
import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ResetPasswordScreen() {
    const router = useRouter();
    const { recovery } = useLocalSearchParams<{ recovery?: string }>();
    const url = Linking.useURL();
    const fromLink = recovery === '1';
    const [linkReady, setLinkReady] = useState<boolean | null>(null);
    const [requestAgain, setRequestAgain] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [status, setStatus] = useState('');
    const [error, setError] = useState('');
    const [completed, setCompleted] = useState(false);
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');

    useEffect(() => {
        if (!fromLink) return;
        let active = true;
        AuthService.openPasswordRecovery(url).then(ready => {
            if (active) setLinkReady(ready);
        }).catch(() => {
            if (active) setLinkReady(false);
        });
        return () => { active = false; };
    }, [fromLink, url]);

    const handlingLink = fromLink && !requestAgain;
    const changingPassword = handlingLink && linkReady === true;
    const submit = async () => {
        setError('');
        setStatus('');
        const address = email.trim();
        if (changingPassword && (password.length < 6 || password !== confirmation)) {
            setError('Enter matching passwords of at least six characters.');
            return;
        }
        if (!changingPassword && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
            setError('Enter a valid email address.');
            return;
        }
        setSubmitting(true);
        try {
            const redirectTo = `${getAppShareUrl('/auth/reset-password')}?recovery=1`;
            const { error: authError } = changingPassword
                ? await AuthService.updateRecoveredPassword(password)
                : await AuthService.requestPasswordReset(address, redirectTo);
            if (authError) throw authError;
            if (changingPassword) {
                setPassword('');
                setConfirmation('');
                setCompleted(true);
                setStatus('Your password was updated.');
            } else {
                setStatus('If an account exists for that email address, check your inbox for a reset link.');
            }
        } catch (err) {
            setError(getFriendlyErrorMessage(err, 'Something went wrong. Please try again.'));
        } finally {
            setSubmitting(false);
        }
    };

    const inputStyle = [styles.input, { color: textColor, borderColor }];
    return (
        <ThemedView style={styles.screen}>
            <SafeAreaView style={styles.screen}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                    <ThemedText type="title">Reset password</ThemedText>
                    {completed ? null : handlingLink && !changingPassword ? (
                        <>
                            <ThemedText>{linkReady === null ? 'Checking your reset link…' : 'This reset link is invalid or expired.'}</ThemedText>
                            {linkReady === false && <ThemedText type="link" accessibilityRole="button" onPress={() => setRequestAgain(true)}>Request a new link</ThemedText>}
                        </>
                    ) : (
                        <>
                            {changingPassword ? (
                                <>
                                    <TextInput accessibilityLabel="New password" placeholder="New password" autoComplete="new-password" secureTextEntry style={inputStyle} value={password} onChangeText={setPassword} />
                                    <TextInput accessibilityLabel="Confirm new password" placeholder="Confirm new password" autoComplete="new-password" secureTextEntry style={inputStyle} value={confirmation} onChangeText={setConfirmation} />
                                </>
                            ) : (
                                <TextInput accessibilityLabel="Email address" placeholder="Email address" autoComplete="email" autoCapitalize="none" keyboardType="email-address" style={inputStyle} value={email} onChangeText={setEmail} />
                            )}
                            <Pressable accessibilityRole="button" disabled={submitting} onPress={submit} style={styles.submit}>
                                <ThemedText style={styles.submitText}>{submitting ? 'Please wait…' : changingPassword ? 'Update password' : 'Send reset link'}</ThemedText>
                            </Pressable>
                        </>
                    )}
                    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
                    {status ? <ThemedText accessibilityLiveRegion="polite">{status}</ThemedText> : null}
                    <ThemedText type="link" accessibilityRole="link" onPress={() => router.replace(completed ? '/(tabs)' : '/(auth)/login')}>
                        {completed ? 'Continue to GymSocial' : 'Back to login'}
                    </ThemedText>
                </ScrollView>
            </SafeAreaView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { flexGrow: 1, justifyContent: 'center', alignSelf: 'center', width: '100%', maxWidth: 450, padding: 24, gap: 16 },
    input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, minHeight: 48 },
    submit: { backgroundColor: '#101828', borderRadius: 12, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
    submitText: { color: '#FFFFFF', fontWeight: '700' },
});
