import { LABELS } from '@/constants/labels';
import { GymSocialLogo, IconSymbol } from '@/elements';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import Animated, {
    Extrapolation,
    FadeIn,
    ZoomIn,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLoginPage } from './useLoginPage';

export function LoginPage({ onClose, initialMode }: { onClose?: () => void, initialMode?: 'login' | 'signup' }) {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const isWeb = Platform.OS === 'web';

    const {
        email,
        setEmail,
        password,
        setPassword,
        isSignUp,
        setIsSignUp,
        loading,
        error,
        setError,
        handleAuth,
        handleGoogleLogin,
        handleAppleLogin,
    } = useLoginPage(initialMode);

    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const errorColor = useThemeColor({}, 'notification');
    const cardBg = useThemeColor({}, 'card');

    const handleClose = () => {
        if (onClose) {
            onClose();
        } else if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    // Animation for the tab switcher - using a shared value for stable cross-platform behavior
    const slide = useSharedValue(isSignUp ? 1 : 0);
    useEffect(() => {
        slide.value = withSpring(isSignUp ? 1 : 0, { damping: 25, stiffness: 150 });
    }, [isSignUp]);

    const indicatorStyle = useAnimatedStyle(() => {
        const translateX = interpolate(
            slide.value,
            [0, 1],
            [0, 100], // Move 100% of the indicator's width
            Extrapolation.CLAMP
        );
        return {
            transform: [{ translateX: `${translateX}%` }]
        };
    });

    const [showPassword, setShowPassword] = useState(false);

    return (
        <View style={[isWeb ? styles.webOverlay : styles.container, { backgroundColor: isWeb ? 'rgba(0,0,0,0.5)' : bgColor }]}>
            {isWeb && (
                <TouchableWithoutFeedback onPress={handleClose}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>
            )}

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : (isWeb ? 'padding' : 'height')}
                style={styles.keyboardView}
            >
                <Animated.View
                    entering={isWeb ? ZoomIn.duration(300) : FadeIn.duration(400)}
                    style={[
                        isWeb ? styles.webModalCard : styles.content,
                        { backgroundColor: isWeb ? cardBg : bgColor }
                    ]}
                >
                    {/* Header */}
                    {onClose && (
                        <View style={[styles.navHeader, !isWeb && { paddingTop: Math.max(insets.top, 12) }]}>
                            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
                                <IconSymbol name={isWeb ? "xmark" : "chevron.left"} size={22} color={textColor} />
                            </TouchableOpacity>
                        </View>
                    )}

                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Title Section */}
                        <View style={styles.headerTextSection}>
                            <GymSocialLogo variant="icon" size={52} style={styles.brandLogo} />
                            <Text style={[styles.title, { color: textColor }]}>
                                {isSignUp ? LABELS.AUTH.JOIN_CLUB : LABELS.AUTH.WELCOME_BACK}
                            </Text>
                            <Text style={[styles.subtitle, { color: secondaryColor }]}>
                                {isSignUp ? 'Start your fitness journey with the community.' : 'Continue where you left off.'}
                            </Text>
                        </View>

                        {/* Tab Switcher */}
                        <View style={styles.tabContainer}>
                            <View style={[styles.tabBackground, { backgroundColor: badgeBg }]}>
                                <Animated.View style={[styles.tabIndicator, indicatorStyle, { backgroundColor: cardBg }]} />
                                <TouchableOpacity
                                    style={styles.tabItem}
                                    onPress={() => setIsSignUp(false)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[
                                        styles.tabLabel,
                                        { color: isSignUp ? secondaryColor : textColor }
                                    ]}>{LABELS.AUTH.LOGIN}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.tabItem}
                                    onPress={() => setIsSignUp(true)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[
                                        styles.tabLabel,
                                        { color: isSignUp ? textColor : secondaryColor }
                                    ]}>{LABELS.AUTH.SIGNUP}</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Form Fields */}
                        <View style={styles.form}>
                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: secondaryColor }]}>EMAIL ADDRESS</Text>
                                <TextInput
                                    style={[styles.inputField, { backgroundColor: badgeBg, color: textColor }]}
                                    placeholder="alex@gym.social"
                                    placeholderTextColor="#94A3B8"
                                    value={email}
                                    onChangeText={(t) => { setEmail(t); setError(null); }}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: secondaryColor }]}>PASSWORD</Text>
                                <View style={[styles.passwordWrapper, { backgroundColor: badgeBg }]}>
                                    <TextInput
                                        style={[styles.passwordInput, { color: textColor }]}
                                        placeholder="••••••••"
                                        placeholderTextColor="#94A3B8"
                                        value={password}
                                        onChangeText={(t) => { setPassword(t); setError(null); }}
                                        secureTextEntry={!showPassword}
                                    />
                                    <TouchableOpacity
                                        style={styles.eyeBtn}
                                        onPress={() => setShowPassword(!showPassword)}
                                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                    >
                                        <IconSymbol
                                            name={showPassword ? "eye.slash" : "eye"}
                                            size={20}
                                            color={secondaryColor}
                                        />
                                    </TouchableOpacity>
                                </View>
                                {!isSignUp && (
                                    <TouchableOpacity style={styles.forgotPassBtn}>
                                        <Text style={[styles.forgotPassText, { color: secondaryColor }]}>Forgot password?</Text>
                                    </TouchableOpacity>
                                )}
                                {isSignUp && (
                                    <TouchableOpacity style={styles.forgotPassBtn}>
                                        <Text style={[styles.forgotPassText, { color: secondaryColor }]}> </Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {error && <Text style={[styles.errorMsg, { color: errorColor }]}>{error}</Text>}

                            {/* Main Action Button - Forced high contrast colors */}
                            <TouchableOpacity
                                style={[styles.primaryButton, { backgroundColor: '#111827' }]}
                                onPress={handleAuth}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.primaryButtonText}>
                                        {isSignUp ? LABELS.AUTH.CREATE_ACCOUNT : LABELS.AUTH.LOGIN}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Divider */}
                        <View style={styles.dividerRow}>
                            <View style={[styles.dividerLine, { backgroundColor: borderColor }]} />
                            <Text style={[styles.dividerText, { color: secondaryColor }]}>OR CONTINUE WITH</Text>
                            <View style={[styles.dividerLine, { backgroundColor: borderColor }]} />
                        </View>

                        {/* Social Buttons */}
                        <View style={styles.socialRow}>
                            <TouchableOpacity
                                style={[styles.socialButton, { borderColor: borderColor, backgroundColor: cardBg }]}
                                onPress={handleGoogleLogin}
                            >
                                <IconSymbol name="g.circle.fill" size={24} color={textColor} />
                                <Text style={[styles.socialButtonText, { color: textColor }]}>Google</Text>
                            </TouchableOpacity>

                            {(Platform.OS === 'ios' || isWeb) && (
                                <TouchableOpacity
                                    style={[styles.socialButton, { borderColor: borderColor, backgroundColor: cardBg }]}
                                    onPress={handleAppleLogin}
                                >
                                    <IconSymbol name="apple.logo" size={24} color={textColor} />
                                    <Text style={[styles.socialButtonText, { color: textColor }]}>Apple</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        {!isWeb && <View style={{ height: insets.bottom + 20 }} />}
                    </ScrollView>
                </Animated.View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    webOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    keyboardView: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        width: '100%',
    },
    webModalCard: {
        width: '90%',
        maxWidth: 480,
        borderRadius: 32,
        padding: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.25,
        shadowRadius: 40,
        elevation: 10,
    },
    navHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
        paddingHorizontal: 8,
        paddingBottom: 24,
    },
    headerTextSection: {
        marginBottom: 32,
    },
    brandLogo: {
        alignSelf: 'flex-start',
        marginBottom: 16,
    },
    title: {
        fontSize: 34,
        fontWeight: '900',
        letterSpacing: -1.2,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        lineHeight: 24,
        fontWeight: '500',
    },
    tabContainer: {
        marginBottom: 32,
    },
    tabBackground: {
        flexDirection: 'row',
        height: 56,
        borderRadius: 28,
        padding: 4,
        position: 'relative',
    },
    tabIndicator: {
        position: 'absolute',
        top: 4,
        left: 4,
        bottom: 4,
        width: '48.5%',
        borderRadius: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: 'bold',
        letterSpacing: 0.8,
    },
    form: {
        gap: 20,
    },
    inputGroup: {
        gap: 8,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: 'bold',
        letterSpacing: 1.2,
        marginLeft: 4,
    },
    inputField: {
        height: 58,
        borderRadius: 18,
        paddingHorizontal: 20,
        fontSize: 16,
        fontWeight: '500',
    },
    passwordWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 58,
        borderRadius: 18,
        paddingLeft: 20,
        paddingRight: 14,
    },
    passwordInput: {
        flex: 1,
        height: '100%',
        fontSize: 16,
        fontWeight: '500',
    },
    eyeBtn: {
        padding: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    forgotPassBtn: {
        alignSelf: 'flex-end',
        paddingVertical: 4,
    },
    forgotPassText: {
        fontSize: 13,
        fontWeight: '600',
    },
    errorMsg: {
        fontSize: 14,
        textAlign: 'center',
        fontWeight: '600',
        paddingHorizontal: 20,
    },
    primaryButton: {
        height: 64,
        borderRadius: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 6,
    },
    primaryButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 17,
        letterSpacing: 0.5,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginVertical: 32,
        paddingHorizontal: 8,
    },
    dividerLine: {
        height: 1,
        flex: 1,
        opacity: 0.6,
    },
    dividerText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.5,
    },
    socialRow: {
        flexDirection: 'row',
        gap: 12,
    },
    socialButton: {
        flex: 1,
        height: 58,
        borderWidth: 1.5,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    socialButtonText: {
        fontSize: 15,
        fontWeight: '700',
    },
});
