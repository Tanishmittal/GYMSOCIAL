import { AuthButton } from '@/elements/auth-button';
import { IconSymbol } from '@/elements/icon-symbol';
import { OTPInput } from '@/elements/otp-input';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import React from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVerifyOtpPage } from './useVerifyOtpPage';

export function VerifyOtpPage() {
    const insets = useSafeAreaInsets();
    const {
        email,
        loading,
        error,
        timer,
        handleVerify,
        handleResend,
        handleBack,
    } = useVerifyOtpPage();

    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');

    return (
        <ThemedView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={[
                        styles.scrollContent,
                        { paddingTop: insets.top + 20 }
                    ]}
                >
                    <TouchableOpacity
                        onPress={handleBack}
                        style={styles.backButton}
                    >
                        <IconSymbol name="chevron.left" size={24} color={accentColor} />
                    </TouchableOpacity>

                    <View style={styles.header}>
                        <ThemedText style={styles.title}>Check your email</ThemedText>
                        <ThemedText style={[styles.subtitle, { color: secondaryText }]}>
                            We{"'"}ve sent a 6-digit code to {'\n'}
                            <ThemedText style={{ fontWeight: 'bold' }}>{email}</ThemedText>
                        </ThemedText>
                    </View>

                    <OTPInput onComplete={handleVerify} />

                    {error && <ThemedText style={styles.errorText}>{error}</ThemedText>}

                    <View style={styles.resendContainer}>
                        <ThemedText style={[styles.resendText, { color: secondaryText }]}>
                            Didn{"'"}t receive the code?
                        </ThemedText>
                        <TouchableOpacity
                            disabled={timer > 0 || loading}
                            onPress={handleResend}
                        >
                            <ThemedText style={[
                                styles.resendAction,
                                { color: timer > 0 ? secondaryText : accentColor }
                            ]}>
                                {timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    <AuthButton
                        title="Verify & Continue"
                        onPress={() => { }} // Auto-submits via OTPInput
                        loading={loading}
                        style={styles.submitButton}
                    />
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
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -10,
        marginBottom: 20,
    },
    header: {
        marginBottom: 32,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        lineHeight: 24,
    },
    errorText: {
        color: '#F04438',
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 20,
    },
    resendContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginTop: 20,
    },
    resendText: {
        fontSize: 14,
    },
    resendAction: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    submitButton: {
        display: 'none', // OTP input auto-submits, but button exists for layout/accessibility
    }
});
