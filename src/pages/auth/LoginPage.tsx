import { LABELS } from '@/constants/labels';
import { GymSocialLogo } from '@/elements';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import Animated, {
    Extrapolation,
    FadeIn,
    FadeInDown,
    FadeInUp,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLoginPage } from './useLoginPage';

export function LoginPage({ onClose, initialMode }: { onClose?: () => void; initialMode?: 'login' | 'signup' }) {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const isWeb = Platform.OS === 'web';
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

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
    const cardBg = useThemeColor({}, 'card');

    const [showPassword, setShowPassword] = useState(false);
    const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);

    const emailInputRef = React.useRef<TextInput>(null);
    const passwordInputRef = React.useRef<TextInput>(null);

    const triggerHaptic = () => {
        try {
            if (Platform.OS !== 'web') {
                Haptics.selectionAsync();
            }
        } catch {
            // No-op
        }
    };

    const handleClose = () => {
        triggerHaptic();
        if (onClose) {
            onClose();
        } else if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    // Smooth animation for tab switcher
    const slide = useSharedValue(isSignUp ? 1 : 0);
    useEffect(() => {
        slide.value = withSpring(isSignUp ? 1 : 0, { damping: 22, stiffness: 180 });
    }, [isSignUp]);

    const indicatorStyle = useAnimatedStyle(() => {
        const translateX = interpolate(
            slide.value,
            [0, 1],
            [0, 100],
            Extrapolation.CLAMP
        );
        return {
            transform: [{ translateX: `${translateX}%` }],
        };
    });

    const handleTabChange = (signUpMode: boolean) => {
        if (isSignUp !== signUpMode) {
            triggerHaptic();
            setIsSignUp(signUpMode);
            setError(null);
        }
    };

    const handlePressAuth = () => {
        try {
            if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
        } catch {
            // No-op
        }
        handleAuth();
    };

    const showBackButton = Boolean(onClose || (!isWeb && router.canGoBack()));

    return (
        <View style={[isWeb ? styles.webOverlay : styles.container, { backgroundColor: isWeb ? 'rgba(0,0,0,0.6)' : bgColor }]}>
            {isWeb && (
                <TouchableWithoutFeedback onPress={handleClose}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>
            )}

            {/* Subtle luxury ambient glow at top */}
            {!isWeb && (
                <LinearGradient
                    colors={
                        isDark
                            ? ['rgba(255, 107, 0, 0.08)', 'rgba(255, 255, 255, 0.02)', 'transparent']
                            : ['rgba(255, 107, 0, 0.05)', 'rgba(0, 0, 0, 0.02)', 'transparent']
                    }
                    style={styles.ambientGlow}
                    pointerEvents="none"
                />
            )}

            {/* Back / Close button */}
            {showBackButton && (
                <View
                    style={[
                        styles.navHeader,
                        isWeb ? { top: 24, right: 24 } : { top: Math.max(insets.top, 14), left: 20 },
                    ]}
                >
                    <TouchableOpacity
                        style={[
                            styles.closeBtn,
                            {
                                backgroundColor: isDark ? '#1C1C1E' : '#F1F5F9',
                                borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                            },
                        ]}
                        onPress={handleClose}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name={isWeb ? 'close' : onClose ? 'close' : 'chevron-back'}
                            size={20}
                            color={textColor}
                        />
                    </TouchableOpacity>
                </View>
            )}

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.keyboardView}
            >
                <Animated.View
                    entering={isWeb ? FadeInUp.duration(300) : FadeIn.duration(400)}
                    style={[
                        isWeb ? styles.webModalCard : styles.content,
                        { backgroundColor: isWeb ? cardBg : 'transparent' },
                    ]}
                >
                    <ScrollView
                        contentContainerStyle={[
                            styles.scrollContent,
                            {
                                paddingTop: Math.max(insets.top + (showBackButton ? 48 : 28), 44),
                                paddingBottom: Math.max(insets.bottom + 20, 36),
                            },
                        ]}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Hero Brand Header */}
                        <Animated.View entering={FadeInDown.duration(400)} style={styles.heroSection}>
                            {/* Emblem Squircle Badge */}
                            <View
                                style={[
                                    styles.logoBadge,
                                    {
                                        backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                                        borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                                    },
                                ]}
                            >
                                <GymSocialLogo variant="icon" size={64} />
                            </View>

                            {/* Club Sub-Tag */}
                            <View
                                style={[
                                    styles.clubTag,
                                    {
                                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                    },
                                ]}
                            >
                                <View style={styles.clubDot} />
                                <Text style={[styles.clubTagText, { color: secondaryColor }]}>GYMSOCIAL CLUB</Text>
                            </View>

                            {/* Main Title & Subtitle */}
                            <Text style={[styles.title, { color: textColor }]}>
                                {isSignUp ? LABELS.AUTH.JOIN_CLUB : LABELS.AUTH.WELCOME_BACK}
                            </Text>
                            <Text style={[styles.subtitle, { color: secondaryColor }]}>
                                {isSignUp
                                    ? 'Start your fitness journey with the community.'
                                    : 'Continue where you left off.'}
                            </Text>
                        </Animated.View>

                        {/* Segmented Pill Tab Switcher */}
                        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.tabContainer}>
                            <View
                                style={[
                                    styles.tabBackground,
                                    {
                                        backgroundColor: isDark ? '#18181B' : '#F1F5F9',
                                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                    },
                                ]}
                            >
                                <Animated.View
                                    style={[
                                        styles.tabIndicator,
                                        indicatorStyle,
                                        {
                                            backgroundColor: isDark ? '#27272A' : '#FFFFFF',
                                        },
                                    ]}
                                />
                                <TouchableOpacity
                                    style={styles.tabItem}
                                    onPress={() => handleTabChange(false)}
                                    activeOpacity={0.8}
                                >
                                    <Text
                                        style={[
                                            styles.tabLabel,
                                            {
                                                color: !isSignUp ? textColor : secondaryColor,
                                                fontWeight: !isSignUp ? '800' : '600',
                                            },
                                        ]}
                                    >
                                        {LABELS.AUTH.LOGIN}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.tabItem}
                                    onPress={() => handleTabChange(true)}
                                    activeOpacity={0.8}
                                >
                                    <Text
                                        style={[
                                            styles.tabLabel,
                                            {
                                                color: isSignUp ? textColor : secondaryColor,
                                                fontWeight: isSignUp ? '800' : '600',
                                            },
                                        ]}
                                    >
                                        {LABELS.AUTH.SIGNUP}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </Animated.View>

                        {/* Form Inputs Section */}
                        <View style={styles.form}>
                            {/* Email Input */}
                            <View style={styles.inputGroup}>
                                <View style={styles.labelRow}>
                                    <Text style={[styles.inputLabel, { color: secondaryColor }]}>EMAIL ADDRESS</Text>
                                </View>
                                <Pressable
                                    onPress={() => emailInputRef.current?.focus()}
                                    style={[
                                        styles.inputWrapper,
                                        {
                                            backgroundColor: isDark ? '#141416' : '#F8FAFC',
                                            borderColor:
                                                focusedField === 'email'
                                                    ? textColor
                                                    : isDark
                                                    ? 'rgba(255,255,255,0.08)'
                                                    : 'rgba(0,0,0,0.08)',
                                        },
                                        focusedField === 'email' && styles.inputWrapperFocused,
                                    ]}
                                >
                                    <Ionicons
                                        name="mail-outline"
                                        size={20}
                                        color={focusedField === 'email' ? textColor : secondaryColor}
                                        style={styles.fieldLeadingIcon}
                                    />
                                    <TextInput
                                        ref={emailInputRef}
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="alex@gym.social"
                                        placeholderTextColor={isDark ? '#52525B' : '#94A3B8'}
                                        value={email}
                                        onChangeText={(t) => {
                                            setEmail(t);
                                            setError(null);
                                        }}
                                        onFocus={() => setFocusedField('email')}
                                        onBlur={() => setFocusedField(null)}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoCorrect={false}
                                    />
                                </Pressable>
                            </View>

                            {/* Password Input */}
                            <View style={styles.inputGroup}>
                                <View style={styles.labelRow}>
                                    <Text style={[styles.inputLabel, { color: secondaryColor }]}>PASSWORD</Text>
                                </View>
                                <Pressable
                                    onPress={() => passwordInputRef.current?.focus()}
                                    style={[
                                        styles.inputWrapper,
                                        {
                                            backgroundColor: isDark ? '#141416' : '#F8FAFC',
                                            borderColor:
                                                focusedField === 'password'
                                                    ? textColor
                                                    : isDark
                                                    ? 'rgba(255,255,255,0.08)'
                                                    : 'rgba(0,0,0,0.08)',
                                        },
                                        focusedField === 'password' && styles.inputWrapperFocused,
                                    ]}
                                >
                                    <Ionicons
                                        name="lock-closed-outline"
                                        size={20}
                                        color={focusedField === 'password' ? textColor : secondaryColor}
                                        style={styles.fieldLeadingIcon}
                                    />
                                    <TextInput
                                        ref={passwordInputRef}
                                        style={[styles.textInput, { color: textColor }]}
                                        placeholder="••••••••"
                                        placeholderTextColor={isDark ? '#52525B' : '#94A3B8'}
                                        value={password}
                                        onChangeText={(t) => {
                                            setPassword(t);
                                            setError(null);
                                        }}
                                        onFocus={() => setFocusedField('password')}
                                        onBlur={() => setFocusedField(null)}
                                        secureTextEntry={!showPassword}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                    />
                                    <TouchableOpacity
                                        style={styles.eyeBtn}
                                        onPress={() => {
                                            triggerHaptic();
                                            setShowPassword(!showPassword);
                                        }}
                                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                                    >
                                        <Ionicons
                                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                            size={20}
                                            color={secondaryColor}
                                        />
                                    </TouchableOpacity>
                                </Pressable>
                                {!isSignUp && (
                                    <TouchableOpacity
                                        style={styles.forgotPassBtn}
                                        activeOpacity={0.7}
                                        onPress={triggerHaptic}
                                    >
                                        <Text style={[styles.forgotPassText, { color: secondaryColor }]}>
                                            Forgot password?
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            {/* Error Alert Pill */}
                            {error && (
                                <Animated.View
                                    entering={FadeIn.duration(200)}
                                    style={[
                                        styles.errorCard,
                                        {
                                            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
                                            borderColor: isDark ? 'rgba(239, 68, 68, 0.25)' : '#FECACA',
                                        },
                                    ]}
                                >
                                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                                    <Text
                                        style={[
                                            styles.errorMsg,
                                            { color: isDark ? '#FCA5A5' : '#DC2626' },
                                        ]}
                                    >
                                        {error}
                                    </Text>
                                </Animated.View>
                            )}

                            {/* Main Submit Action Button */}
                            <TouchableOpacity
                                style={[
                                    styles.primaryButton,
                                    {
                                        backgroundColor: isDark ? '#FFFFFF' : '#0F172A',
                                        opacity: loading ? 0.8 : 1,
                                    },
                                ]}
                                onPress={handlePressAuth}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color={isDark ? '#000000' : '#FFFFFF'} />
                                ) : (
                                    <>
                                        <Text
                                            style={[
                                                styles.primaryButtonText,
                                                { color: isDark ? '#000000' : '#FFFFFF' },
                                            ]}
                                        >
                                            {isSignUp ? LABELS.AUTH.CREATE_ACCOUNT : LABELS.AUTH.LOGIN}
                                        </Text>
                                        <Ionicons
                                            name="arrow-forward"
                                            size={18}
                                            color={isDark ? '#000000' : '#FFFFFF'}
                                        />
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Divider */}
                        <Animated.View entering={FadeInDown.delay(240).duration(400)} style={styles.dividerRow}>
                            <View
                                style={[
                                    styles.dividerLine,
                                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' },
                                ]}
                            />
                            <Text style={[styles.dividerText, { color: secondaryColor }]}>OR CONTINUE WITH</Text>
                            <View
                                style={[
                                    styles.dividerLine,
                                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' },
                                ]}
                            />
                        </Animated.View>

                        {/* Social Buttons */}
                        <Animated.View entering={FadeInDown.delay(280).duration(400)} style={styles.socialRow}>
                            <TouchableOpacity
                                style={[
                                    styles.socialButton,
                                    {
                                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                                        backgroundColor: isDark ? '#141416' : '#FFFFFF',
                                    },
                                ]}
                                onPress={() => {
                                    triggerHaptic();
                                    handleGoogleLogin();
                                }}
                                activeOpacity={0.8}
                            >
                                <FontAwesome6 name="google" size={18} color={textColor} />
                                <Text style={[styles.socialButtonText, { color: textColor }]}>Google</Text>
                            </TouchableOpacity>

                            {(Platform.OS === 'ios' || isWeb) && (
                                <TouchableOpacity
                                    style={[
                                        styles.socialButton,
                                        {
                                            borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                                            backgroundColor: isDark ? '#141416' : '#FFFFFF',
                                        },
                                    ]}
                                    onPress={() => {
                                        triggerHaptic();
                                        handleAppleLogin();
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <FontAwesome6 name="apple" size={20} color={textColor} />
                                    <Text style={[styles.socialButtonText, { color: textColor }]}>Apple</Text>
                                </TouchableOpacity>
                            )}
                        </Animated.View>

                        {/* Footer Security / Terms */}
                        <Animated.View entering={FadeIn.delay(320).duration(400)} style={styles.footerSection}>
                            <View style={styles.securityRow}>
                                <Ionicons
                                    name="shield-checkmark-outline"
                                    size={14}
                                    color={secondaryColor}
                                    style={{ opacity: 0.7 }}
                                />
                                <Text style={[styles.securityText, { color: secondaryColor }]}>
                                    End-to-End Encrypted • Official GymSocial Network
                                </Text>
                            </View>
                        </Animated.View>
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
    ambientGlow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 320,
    },
    keyboardView: {
        flex: 1,
        width: '100%',
    },
    content: {
        flex: 1,
        width: '100%',
    },
    webModalCard: {
        width: '92%',
        maxWidth: 460,
        borderRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 24 },
        shadowOpacity: 0.3,
        shadowRadius: 40,
        elevation: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    navHeader: {
        position: 'absolute',
        zIndex: 20,
    },
    closeBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 26,
        maxWidth: 440,
        width: '100%',
        alignSelf: 'center',
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 26,
    },
    logoBadge: {
        width: 82,
        height: 82,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 4,
    },
    clubTag: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
        borderWidth: 1,
        gap: 6,
        marginBottom: 12,
    },
    clubDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#FF6B00',
    },
    clubTagText: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.6,
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -0.8,
        marginBottom: 6,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
        textAlign: 'center',
        maxWidth: 290,
    },
    tabContainer: {
        marginBottom: 24,
    },
    tabBackground: {
        flexDirection: 'row',
        height: 50,
        borderRadius: 25,
        padding: 4,
        borderWidth: 1,
        position: 'relative',
    },
    tabIndicator: {
        position: 'absolute',
        top: 4,
        left: 4,
        bottom: 4,
        width: '49%',
        borderRadius: 21,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 2,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2,
    },
    tabLabel: {
        fontSize: 12,
        letterSpacing: 1.2,
    },
    form: {
        gap: 16,
    },
    inputGroup: {
        gap: 6,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 4,
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 56,
        borderRadius: 16,
        paddingHorizontal: 16,
        borderWidth: 1.5,
    },
    inputWrapperFocused: {
        borderWidth: 1.5,
    },
    fieldLeadingIcon: {
        marginRight: 12,
    },
    textInput: {
        flex: 1,
        height: '100%',
        fontSize: 15,
        fontWeight: '600',
        paddingVertical: 0,
    },
    eyeBtn: {
        padding: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    forgotPassBtn: {
        alignSelf: 'flex-end',
        paddingVertical: 4,
        paddingHorizontal: 2,
        marginTop: 2,
    },
    forgotPassText: {
        fontSize: 12,
        fontWeight: '600',
    },
    errorCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 12,
        borderWidth: 1,
    },
    errorMsg: {
        fontSize: 13,
        fontWeight: '600',
        flex: 1,
    },
    primaryButton: {
        height: 58,
        borderRadius: 29,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 18,
        elevation: 5,
    },
    primaryButtonText: {
        fontWeight: '800',
        fontSize: 15,
        letterSpacing: 0.8,
    },
    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginVertical: 22,
        paddingHorizontal: 4,
    },
    dividerLine: {
        height: 1,
        flex: 1,
    },
    dividerText: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.6,
    },
    socialRow: {
        flexDirection: 'row',
        gap: 12,
    },
    socialButton: {
        flex: 1,
        height: 52,
        borderWidth: 1.5,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
    socialButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
    footerSection: {
        marginTop: 24,
        alignItems: 'center',
    },
    securityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    securityText: {
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 0.3,
        opacity: 0.75,
    },
});
