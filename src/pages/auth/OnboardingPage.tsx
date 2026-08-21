import { IconSymbol } from '@/elements/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    Keyboard,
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
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboardingPage } from './useOnboardingPage';

export function OnboardingPage() {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const isWeb = Platform.OS === 'web';

    const {
        loading,
        avatar,
        pickImage,
        removeAvatar,
        displayName,
        handleDisplayNameChange,
        username,
        handleUsernameChange,
        usernameStatus,
        usernameError,
        dob,
        handleDobChange,
        dobError,
        calculatedAge,
        isFormValid,
        handleComplete,
    } = useOnboardingPage();

    const bgColor = useThemeColor({}, 'background');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const borderColor = useThemeColor({}, 'border');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const cardBg = useThemeColor({}, 'card');

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(auth)/login');
        }
    };

    const mainContent = (
        <Animated.View
            entering={isWeb ? ZoomIn.duration(280) : FadeInDown.duration(350)}
            style={[
                isWeb ? styles.webModalCard : styles.mobileContent,
                { backgroundColor: isWeb ? cardBg : bgColor }
            ]}
        >
            {/* Header Navigation Bar */}
            <View style={[styles.headerRow, !isWeb && { paddingTop: Math.max(insets.top, 16) }]}>
                <TouchableOpacity
                    style={[styles.navBtn, { backgroundColor: badgeBg }]}
                    onPress={safelyBack}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    activeOpacity={0.7}
                >
                    <IconSymbol name="chevron.left" size={20} color={textColor} />
                </TouchableOpacity>

                <View style={[styles.stepPill, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.stepPillText, { color: secondaryColor }]}>PROFILE SETUP</Text>
                </View>

                <View style={styles.navPlaceholder} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={[
                    styles.scrollContent,
                    { paddingBottom: Math.max(insets.bottom + 40, 50) }
                ]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                automaticallyAdjustKeyboardInsets={true}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                    <View>
                        {/* Heading */}
                        <View style={styles.titleSection}>
                            <Text style={[styles.mainTitle, { color: textColor }]}>Create your profile</Text>
                            <Text style={[styles.subtitle, { color: secondaryColor }]}>
                                Enter your personal details to get started with the community.
                            </Text>
                        </View>

                        {/* Avatar Picker Section */}
                        <View style={styles.avatarSection}>
                            <TouchableOpacity
                                style={[
                                    styles.avatarContainer,
                                    { borderColor: avatar ? textColor : borderColor, backgroundColor: badgeBg }
                                ]}
                                onPress={pickImage}
                                activeOpacity={0.85}
                            >
                                {avatar ? (
                                    <Image source={{ uri: avatar }} style={styles.avatarImage} />
                                ) : (
                                    <View style={styles.avatarPlaceholder}>
                                        <IconSymbol name="camera.fill" size={32} color={secondaryColor} />
                                        <Text style={[styles.avatarPromptText, { color: secondaryColor }]}>Add Photo</Text>
                                    </View>
                                )}

                                <View style={[styles.avatarBadge, { backgroundColor: textColor }]}>
                                    <IconSymbol name="camera.fill" size={14} color={bgColor} />
                                </View>
                            </TouchableOpacity>

                            {avatar ? (
                                <View style={styles.avatarActionsRow}>
                                    <TouchableOpacity onPress={pickImage} style={styles.avatarActionBtn}>
                                        <Text style={[styles.avatarActionText, { color: textColor }]}>Change</Text>
                                    </TouchableOpacity>
                                    <Text style={[styles.avatarActionDivider, { color: secondaryColor }]}>•</Text>
                                    <TouchableOpacity onPress={removeAvatar} style={styles.avatarActionBtn}>
                                        <Text style={[styles.avatarActionText, { color: '#EF4444' }]}>Remove</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : null}
                        </View>

                        {/* Form Fields */}
                        <View style={styles.formSection}>
                            {/* Display Name Input */}
                            <View style={styles.inputGroup}>
                                <Text style={[styles.inputLabel, { color: secondaryColor }]}>DISPLAY NAME</Text>
                                <View style={[styles.inputWrapper, { backgroundColor: badgeBg, borderColor }]}>
                                    <View style={styles.inputIcon}>
                                        <IconSymbol name="person.fill" size={18} color={secondaryColor} />
                                    </View>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        value={displayName}
                                        onChangeText={handleDisplayNameChange}
                                        placeholder="e.g. Alex Johnson"
                                        placeholderTextColor="#8E8E93"
                                        autoCapitalize="words"
                                        autoCorrect={false}
                                        maxLength={50}
                                        returnKeyType="next"
                                    />
                                </View>
                            </View>

                            {/* Username Input */}
                            <View style={styles.inputGroup}>
                                <View style={styles.labelRow}>
                                    <Text style={[styles.inputLabel, { color: secondaryColor }]}>USERNAME</Text>
                                    {usernameStatus === 'available' && (
                                        <View style={styles.statusBadgeSuccess}>
                                            <IconSymbol name="checkmark.circle.fill" size={13} color="#10B981" />
                                            <Text style={styles.statusTextSuccess}>Available</Text>
                                        </View>
                                    )}
                                </View>
                                <View
                                    style={[
                                        styles.inputWrapper,
                                        { backgroundColor: badgeBg, borderColor },
                                        usernameError ? { borderColor: '#EF4444' } : null,
                                        usernameStatus === 'available' ? { borderColor: '#10B981' } : null,
                                    ]}
                                >
                                    <Text style={[styles.usernamePrefix, { color: secondaryColor }]}>@</Text>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        value={username}
                                        onChangeText={handleUsernameChange}
                                        placeholder="alex_johnson"
                                        placeholderTextColor="#8E8E93"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        maxLength={24}
                                        returnKeyType="next"
                                    />
                                    {usernameStatus === 'checking' && (
                                        <ActivityIndicator size="small" color={secondaryColor} style={styles.fieldRightStatus} />
                                    )}
                                </View>
                                {usernameError ? (
                                    <Text style={styles.errorText}>{usernameError}</Text>
                                ) : (
                                    <Text style={[styles.helperText, { color: secondaryColor }]}>
                                        Letters, numbers, and underscores (3-24 characters)
                                    </Text>
                                )}
                            </View>

                            {/* Date of Birth Input */}
                            <View style={styles.inputGroup}>
                                <View style={styles.labelRow}>
                                    <Text style={[styles.inputLabel, { color: secondaryColor }]}>DATE OF BIRTH (DOB)</Text>
                                    {calculatedAge !== null && !dobError && (
                                        <View style={[styles.ageBadge, { backgroundColor: textColor }]}>
                                            <Text style={[styles.ageBadgeText, { color: bgColor }]}>{calculatedAge} yrs old</Text>
                                        </View>
                                    )}
                                </View>
                                <View
                                    style={[
                                        styles.inputWrapper,
                                        { backgroundColor: badgeBg, borderColor },
                                        dobError ? { borderColor: '#EF4444' } : null,
                                        calculatedAge !== null && !dobError ? { borderColor: '#10B981' } : null,
                                    ]}
                                >
                                    <View style={styles.inputIcon}>
                                        <IconSymbol name="calendar" size={18} color={secondaryColor} />
                                    </View>
                                    <TextInput
                                        style={[styles.textInput, { color: textColor }]}
                                        value={dob}
                                        onChangeText={handleDobChange}
                                        placeholder="YYYY-MM-DD"
                                        placeholderTextColor="#8E8E93"
                                        keyboardType="numeric"
                                        maxLength={10}
                                        returnKeyType="done"
                                        onSubmitEditing={isFormValid ? handleComplete : undefined}
                                    />
                                </View>
                                {dobError ? (
                                    <Text style={styles.errorText}>{dobError}</Text>
                                ) : (
                                    <Text style={[styles.helperText, { color: secondaryColor }]}>
                                        Format: YYYY-MM-DD (Must be at least 13 years old)
                                    </Text>
                                )}
                            </View>
                        </View>

                        {/* Actions Section inside ScrollView */}
                        <View style={styles.actionContainer}>
                            <TouchableOpacity
                                style={[
                                    styles.primaryBtn,
                                    { backgroundColor: textColor },
                                    (!isFormValid || loading) && styles.primaryBtnDisabled
                                ]}
                                onPress={handleComplete}
                                disabled={!isFormValid || loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color={bgColor} />
                                ) : (
                                    <Text style={[styles.primaryBtnText, { color: bgColor }]}>Complete Profile</Text>
                                )}
                            </TouchableOpacity>
                            <Text style={[styles.disclaimerText, { color: secondaryColor }]}>
                                You can edit your photo and information anytime in profile settings.
                            </Text>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </ScrollView>
        </Animated.View>
    );

    if (isWeb) {
        return (
            <View style={styles.webOverlay}>
                <TouchableWithoutFeedback onPress={safelyBack}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>
                <KeyboardAvoidingView behavior="padding" style={styles.keyboardView}>
                    {mainContent}
                </KeyboardAvoidingView>
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: bgColor }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                {mainContent}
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
        backgroundColor: 'rgba(0,0,0,0.6)',
        padding: 16,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    keyboardView: {
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    mobileContent: {
        flex: 1,
        width: '100%',
    },
    webModalCard: {
        width: '100%',
        maxWidth: 480,
        maxHeight: '92%',
        borderRadius: 28,
        paddingHorizontal: 28,
        paddingTop: 24,
        paddingBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 16 },
        shadowOpacity: 0.25,
        shadowRadius: 36,
        elevation: 12,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 12,
    },
    navBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepPill: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 12,
    },
    stepPillText: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    navPlaceholder: {
        width: 38,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingTop: 8,
    },
    titleSection: {
        marginBottom: 24,
        alignItems: 'center',
    },
    mainTitle: {
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: -0.5,
        textAlign: 'center',
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 14,
        lineHeight: 20,
        textAlign: 'center',
        paddingHorizontal: 16,
    },
    avatarSection: {
        alignItems: 'center',
        marginBottom: 28,
    },
    avatarContainer: {
        width: 110,
        height: 110,
        borderRadius: 55,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        position: 'relative',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 55,
    },
    avatarPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    avatarPromptText: {
        fontSize: 12,
        fontWeight: '600',
    },
    avatarBadge: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#FFFFFF',
    },
    avatarActionsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        gap: 8,
    },
    avatarActionBtn: {
        paddingVertical: 4,
        paddingHorizontal: 6,
    },
    avatarActionText: {
        fontSize: 13,
        fontWeight: '600',
    },
    avatarActionDivider: {
        fontSize: 12,
    },
    formSection: {
        gap: 20,
        marginBottom: 28,
    },
    inputGroup: {
        gap: 6,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    inputLabel: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
    },
    statusBadgeSuccess: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statusTextSuccess: {
        fontSize: 11,
        fontWeight: '600',
        color: '#10B981',
    },
    ageBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    ageBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
    },
    inputIcon: {
        marginRight: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    usernamePrefix: {
        fontSize: 16,
        fontWeight: '700',
        marginRight: 4,
    },
    textInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '500',
        paddingVertical: 0,
    },
    fieldRightStatus: {
        marginLeft: 8,
    },
    helperText: {
        fontSize: 12,
        marginTop: 2,
    },
    errorText: {
        fontSize: 12,
        color: '#EF4444',
        fontWeight: '500',
        marginTop: 2,
    },
    actionContainer: {
        gap: 10,
        alignItems: 'center',
        marginTop: 4,
    },
    primaryBtn: {
        height: 52,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 3,
    },
    primaryBtnDisabled: {
        opacity: 0.45,
        shadowOpacity: 0,
        elevation: 0,
    },
    primaryBtnText: {
        fontWeight: '700',
        fontSize: 16,
        letterSpacing: 0.3,
    },
    disclaimerText: {
        fontSize: 11,
        textAlign: 'center',
        lineHeight: 16,
    },
});
