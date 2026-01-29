import { IconSymbol } from '@/elements/icon-symbol';
import { useRouter } from 'expo-router';
import React from 'react';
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
import Animated, { FadeIn, ZoomIn, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLoginPage } from './useLoginPage';

export function LoginPage({ onClose }: { onClose?: () => void }) {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const isWeb = Platform.OS === 'web';

    const handleClose = () => {
        if (onClose) {
            onClose();
        } else if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };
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
    } = useLoginPage();

    const indicatorStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: withSpring(isSignUp ? 1 : 0, { damping: 20, stiffness: 120 }) * 100 + '%' }]
    }));

    const content = (
        <Animated.View
            entering={isWeb ? ZoomIn.duration(300) : FadeIn.duration(400)}
            style={isWeb ? styles.webModalCard : styles.content}
        >
            {/* Header with Navigation */}
            <View style={[styles.navHeader, !isWeb && { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity style={styles.backBtn} onPress={handleClose}>
                    <IconSymbol name={isWeb ? "xmark" : "chevron.left"} size={24} color="#000" />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={[styles.scrollContent, isWeb && { paddingHorizontal: 0 }]}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* Title Section */}
                <View style={styles.headerTextSection}>
                    <Text style={styles.title}>{isSignUp ? 'Join the Club' : 'Welcome Back'}</Text>
                    <Text style={styles.subtitle}>
                        {isSignUp ? 'Start your fitness journey with the community.' : 'Continue where you left off.'}
                    </Text>
                </View>

                {/* Tab Switcher */}
                <View style={styles.tabContainer}>
                    <View style={styles.tabBackground}>
                        <Animated.View style={[styles.tabIndicator, indicatorStyle]} />
                        <TouchableOpacity
                            style={styles.tabItem}
                            onPress={() => setIsSignUp(false)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.tabLabel, !isSignUp && styles.tabLabelActive]}>LOG IN</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.tabItem}
                            onPress={() => setIsSignUp(true)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.tabLabel, isSignUp && styles.tabLabelActive]}>SIGN UP</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <View style={styles.inputContainer}>
                        <Text style={styles.label}>EMAIL ADDRESS</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="alex@gym.social"
                            placeholderTextColor="#999"
                            value={email}
                            onChangeText={(t) => { setEmail(t); setError(null); }}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                    </View>

                    <View style={styles.inputContainer}>
                        <Text style={styles.label}>PASSWORD</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="••••••••"
                            placeholderTextColor="#999"
                            value={password}
                            onChangeText={(t) => { setPassword(t); setError(null); }}
                            secureTextEntry
                        />
                        {!isSignUp && (
                            <TouchableOpacity style={styles.forgotBtn}>
                                <Text style={styles.forgotText}>Forgot password?</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {error && <Text style={styles.errorText}>{error}</Text>}

                    <TouchableOpacity
                        style={styles.mainBtn}
                        onPress={handleAuth}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.mainBtnText}>{isSignUp ? 'CREATE ACCOUNT' : 'LOG IN'}</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Social Login Section */}
                <View style={!isWeb && { paddingBottom: insets.bottom + 20 }}>
                    <View style={styles.divider}>
                        <View style={styles.line} />
                        <Text style={styles.orText}>OR CONTINUE WITH</Text>
                        <View style={styles.line} />
                    </View>

                    <View style={styles.socialRow}>
                        <TouchableOpacity style={styles.socialBtn} onPress={handleGoogleLogin}>
                            <View style={styles.socialIconBg}>
                                <IconSymbol name="g.circle.fill" size={24} color="#000" />
                            </View>
                            <Text style={styles.socialBtnText}>Google</Text>
                        </TouchableOpacity>

                        {(Platform.OS === 'ios' || isWeb) && (
                            <TouchableOpacity style={styles.socialBtn} onPress={handleAppleLogin}>
                                <View style={styles.socialIconBg}>
                                    <IconSymbol name="apple.logo" size={24} color="#000" />
                                </View>
                                <Text style={styles.socialBtnText}>Apple</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

            </ScrollView>
        </Animated.View>
    );

    if (isWeb) {
        return (
            <View style={styles.webOverlay}>
                <TouchableWithoutFeedback onPress={handleClose}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>
                <KeyboardAvoidingView behavior="padding" style={styles.keyboardView}>
                    {content}
                </KeyboardAvoidingView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
            >
                {content}
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    webOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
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
        backgroundColor: '#FFFFFF',
        borderRadius: 32,
        padding: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.2,
        shadowRadius: 40,
        elevation: 10,
    },
    navHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -10,
    },
    scrollContent: {
        paddingHorizontal: 32,
        paddingBottom: 40,
    },
    headerTextSection: {
        marginBottom: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: '#000',
        letterSpacing: -1,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        lineHeight: 24,
    },
    tabContainer: {
        marginBottom: 32,
    },
    tabBackground: {
        flexDirection: 'row',
        height: 54,
        backgroundColor: '#F5F5F7',
        borderRadius: 27,
        padding: 5,
        position: 'relative',
    },
    tabIndicator: {
        position: 'absolute',
        top: 5,
        left: 5,
        bottom: 5,
        width: '48.5%', // Slightly less than 50% to account for padding
        backgroundColor: '#FFFFFF',
        borderRadius: 22,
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
        zIndex: 1,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#999',
        letterSpacing: 1,
    },
    tabLabelActive: {
        color: '#000',
    },
    form: {
        gap: 24,
    },
    inputContainer: {
        gap: 8,
    },
    label: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#999',
        letterSpacing: 1,
    },
    input: {
        height: 56,
        backgroundColor: '#F5F5F7',
        borderRadius: 16,
        paddingHorizontal: 20,
        fontSize: 16,
        color: '#000',
        fontWeight: '500',
    },
    forgotBtn: {
        alignSelf: 'trailing',
        marginTop: 4,
    },
    forgotText: {
        fontSize: 13,
        color: '#666',
        textAlign: 'right',
    },
    errorText: {
        color: '#FF2D55',
        fontSize: 14,
        textAlign: 'center',
    },
    mainBtn: {
        height: 60,
        backgroundColor: '#000',
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 5,
    },
    mainBtnText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
        letterSpacing: 0.5,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginVertical: 10,
    },
    line: {
        height: 1,
        backgroundColor: '#EEE',
        flex: 1,
    },
    orText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#BBB',
        letterSpacing: 1,
    },
    socialRow: {
        flexDirection: 'row',
        gap: 16,
    },
    socialBtn: {
        flex: 1,
        height: 56,
        backgroundColor: '#FFF',
        borderWidth: 1.5,
        borderColor: '#EEE',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    socialIconBg: {
        // Just for layout
    },
    socialBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
    },
});
