import { AuthButton } from '@/components/ui/auth-button';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AuthService } from '@/services/auth.service';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LoginScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');
    const accentColor = useThemeColor({}, 'accent');

    const handleAuth = async () => {
        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address');
            return;
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setError(null);
        setLoading(true);
        try {
            const { error: authError } = isSignUp
                ? await AuthService.signUp(email, password)
                : await AuthService.signInWithPassword(email, password);

            if (authError) {
                setError(authError.message);
            } else {
                // If it's a new signup, it might redirect to onboarding or stay logged in
                // depending on Supabase settings. Since confirmation is disabled,
                // it should log them in immediately.
            }
        } catch (e: any) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        const { error } = await AuthService.signInWithGoogle();
        if (error) setError(error.message);
        setLoading(false);
    };

    const handleAppleLogin = async () => {
        setLoading(true);
        const { error } = await AuthService.signInWithApple();
        if (error) setError(error.message);
        setLoading(false);
    };

    return (
        <ThemedView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }
                    ]}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <View style={[styles.logoContainer, { backgroundColor: accentColor }]}>
                            <IconSymbol name="dumbbell.fill" size={40} color="#FFF" />
                        </View>
                        <ThemedText style={styles.title}>GymSocial</ThemedText>
                        <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                            {isSignUp ? 'Create an account to start your journey' : 'Welcome back, athlete!'}
                        </ThemedText>
                    </View>

                    <View style={styles.tabContainer}>
                        <TouchableOpacity
                            onPress={() => setIsSignUp(false)}
                            style={[styles.tab, !isSignUp && { borderBottomColor: accentColor, borderBottomWidth: 2 }]}
                        >
                            <ThemedText style={[styles.tabText, !isSignUp && { color: accentColor }]}>Login</ThemedText>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => setIsSignUp(true)}
                            style={[styles.tab, isSignUp && { borderBottomColor: accentColor, borderBottomWidth: 2 }]}
                        >
                            <ThemedText style={[styles.tabText, isSignUp && { color: accentColor }]}>Sign Up</ThemedText>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Email Address</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor, backgroundColor: cardBg }
                                ]}
                                placeholder="Enter your email"
                                placeholderTextColor={secondaryText}
                                value={email}
                                onChangeText={(text) => {
                                    setEmail(text);
                                    if (error) setError(null);
                                }}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                autoComplete="email"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Password</ThemedText>
                            <TextInput
                                style={[
                                    styles.input,
                                    { color: textColor, borderColor, backgroundColor: cardBg }
                                ]}
                                placeholder="Enter your password"
                                placeholderTextColor={secondaryText}
                                value={password}
                                onChangeText={(text) => {
                                    setPassword(text);
                                    if (error) setError(null);
                                }}
                                secureTextEntry
                                autoComplete="password"
                            />
                            {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}
                        </View>

                        <AuthButton
                            title={isSignUp ? 'Create Account' : 'Sign In'}
                            onPress={handleAuth}
                            loading={loading}
                        />

                        <View style={styles.divider}>
                            <View style={[styles.line, { backgroundColor: borderColor }]} />
                            <ThemedText style={[styles.dividerText, { color: secondaryText }]}>
                                OR
                            </ThemedText>
                            <View style={[styles.line, { backgroundColor: borderColor }]} />
                        </View>

                        <AuthButton
                            title="Continue with Google"
                            variant="social"
                            icon="star.fill"
                            onPress={handleGoogleLogin}
                        />

                        {Platform.OS === 'ios' && (
                            <AuthButton
                                title="Continue with Apple"
                                variant="social"
                                icon="person.fill"
                                onPress={handleAppleLogin}
                            />
                        )}
                    </View>

                    <View style={styles.footer}>
                        <ThemedText style={[styles.footerText, { color: secondaryText }]}>
                            {isSignUp ? 'By signing up, you agree to our ' : 'By continuing, you agree to our '}
                            <ThemedText style={{ fontWeight: 'bold' }}>Terms of Service</ThemedText> and <ThemedText style={{ fontWeight: 'bold' }}>Privacy Policy</ThemedText>.
                        </ThemedText>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    logoContainer: {
        width: 80,
        height: 80,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        lineHeight: 24,
    },
    tabContainer: {
        flexDirection: 'row',
        marginBottom: 32,
    },
    tab: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
    },
    tabText: {
        fontSize: 16,
        fontWeight: 'bold',
        opacity: 0.8,
    },
    form: {
        width: '100%',
    },
    inputGroup: {
        marginBottom: 16,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginLeft: 4,
    },
    input: {
        height: 56,
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 16,
        fontSize: 16,
    },
    errorText: {
        color: '#F04438',
        fontSize: 13,
        marginTop: 6,
        marginLeft: 4,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    line: {
        flex: 1,
        height: 1,
    },
    dividerText: {
        marginHorizontal: 16,
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        marginTop: 'auto',
        paddingTop: 40,
    },
    footerText: {
        fontSize: 13,
        textAlign: 'center',
        lineHeight: 20,
    }
});
