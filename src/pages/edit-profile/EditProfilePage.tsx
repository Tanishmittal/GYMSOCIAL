import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEditProfilePage } from './useEditProfilePage';

export function EditProfilePage() {
    const isDark = useColorScheme() === 'dark';
    const insets = useSafeAreaInsets();
    const {
        name,
        setName,
        username,
        setUsername,
        usernameStatus,
        usernameError,
        bio,
        setBio,
        avatarUrl,
        initialLoading,
        loading,
        isUploading,
        pickImage,
        handleSave,
        handleCancel,
    } = useEditProfilePage();

    const isSaveDisabled =
        loading ||
        isUploading ||
        initialLoading ||
        usernameStatus === 'invalid' ||
        usernameStatus === 'taken' ||
        usernameStatus === 'checking';

    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');

    const triggerHaptic = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
    };

    const bgColor = isDark ? '#08080A' : '#FAFAFC';
    const surfaceColor = isDark ? '#141418' : '#FFFFFF';
    const inputBorder = isDark ? '#26262E' : '#E5E7EB';

    return (
        <ThemedView style={[styles.container, { backgroundColor: bgColor }]}>
            {/* Sleek Header */}
            <View
                style={[
                    styles.header,
                    {
                        paddingTop: Math.max(insets.top + 6, 14),
                        borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                        backgroundColor: bgColor,
                    },
                ]}
            >
                <TouchableOpacity
                    onPress={() => {
                        triggerHaptic();
                        handleCancel();
                    }}
                    style={[
                        styles.headerCircleBtn,
                        {
                            backgroundColor: isDark ? '#16161A' : '#FFFFFF',
                            borderColor: isDark ? '#2A2A30' : '#E8E8ED',
                        },
                    ]}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityLabel="Cancel"
                    accessibilityRole="button"
                >
                    <IconSymbol name="xmark" size={19} color={textColor} />
                </TouchableOpacity>

                <ThemedText style={styles.headerTitle}>Edit Profile</ThemedText>

                <TouchableOpacity
                    onPress={() => {
                        triggerHaptic();
                        handleSave();
                    }}
                    disabled={isSaveDisabled}
                    style={[
                        styles.savePillBtn,
                        {
                            backgroundColor: isDark ? '#FFFFFF' : '#0F172A',
                            opacity: isSaveDisabled ? 0.5 : 1,
                        },
                    ]}
                    activeOpacity={0.8}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    accessibilityLabel="Save profile"
                    accessibilityRole="button"
                >
                    {loading ? (
                        <ActivityIndicator size="small" color={isDark ? '#000000' : '#FFFFFF'} />
                    ) : (
                        <ThemedText
                            style={[
                                styles.savePillText,
                                { color: isDark ? '#000000' : '#FFFFFF' },
                            ]}
                        >
                            Save
                        </ThemedText>
                    )}
                </TouchableOpacity>
            </View>

            {initialLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={accentColor} />
                </View>
            ) : (
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={{ flex: 1 }}
                >
                    <ScrollView
                        contentContainerStyle={[
                            styles.scrollContent,
                            { paddingBottom: Math.max(insets.bottom + 32, 40) },
                        ]}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Avatar Selection */}
                        <View style={styles.avatarSection}>
                            <TouchableOpacity
                                style={styles.avatarWrapper}
                                onPress={() => {
                                    triggerHaptic();
                                    pickImage();
                                }}
                                disabled={isUploading}
                                activeOpacity={0.85}
                            >
                                <Avatar
                                    uri={avatarUrl || undefined}
                                    name={name}
                                    size={96}
                                    style={isUploading ? { opacity: 0.6 } : undefined}
                                />
                                {isUploading && (
                                    <View style={styles.uploadOverlay}>
                                        <ActivityIndicator size="small" color="#FFF" />
                                    </View>
                                )}
                                <View
                                    style={[
                                        styles.avatarEditIcon,
                                        {
                                            backgroundColor: isDark ? '#FFFFFF' : '#0F172A',
                                            borderColor: bgColor,
                                        },
                                    ]}
                                >
                                    <IconSymbol
                                        name="camera.fill"
                                        size={16}
                                        color={isDark ? '#000000' : '#FFFFFF'}
                                    />
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.changePhotoBtn}
                                onPress={() => {
                                    triggerHaptic();
                                    pickImage();
                                }}
                                disabled={isUploading}
                                hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
                            >
                                <ThemedText style={[styles.changePhotoText, { color: textColor }]}>
                                    {isUploading ? 'Uploading photo...' : 'Change Profile Photo'}
                                </ThemedText>
                            </TouchableOpacity>
                        </View>

                        {/* Form Fields */}
                        <View style={styles.form}>
                            <View style={styles.inputGroup}>
                                <ThemedText style={[styles.label, { color: secondaryText }]}>
                                    NAME
                                </ThemedText>
                                <TextInput
                                    style={[
                                        styles.input,
                                        {
                                            color: textColor,
                                            borderColor: inputBorder,
                                            backgroundColor: surfaceColor,
                                        },
                                    ]}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="Your Name"
                                    placeholderTextColor={secondaryText}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={[styles.label, { color: secondaryText }]}>
                                    USERNAME
                                </ThemedText>
                                <View style={styles.usernameInputWrapper}>
                                    <ThemedText style={[styles.atSymbol, { color: secondaryText }]}>
                                        @
                                    </ThemedText>
                                    <TextInput
                                        style={[
                                            styles.input,
                                            styles.usernameInput,
                                            {
                                                color: textColor,
                                                borderColor:
                                                    usernameStatus === 'taken' || usernameStatus === 'invalid'
                                                        ? '#EF4444'
                                                        : usernameStatus === 'available'
                                                        ? '#10B981'
                                                        : inputBorder,
                                                backgroundColor: surfaceColor,
                                            },
                                        ]}
                                        value={username}
                                        onChangeText={setUsername}
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        maxLength={24}
                                        placeholder="username"
                                        placeholderTextColor={secondaryText}
                                    />
                                    <View style={styles.usernameStatusIcon}>
                                        {usernameStatus === 'checking' && (
                                            <ActivityIndicator size="small" color={secondaryText} />
                                        )}
                                        {usernameStatus === 'available' && (
                                            <IconSymbol name="checkmark.circle.fill" size={18} color="#10B981" />
                                        )}
                                        {(usernameStatus === 'taken' || usernameStatus === 'invalid') && (
                                            <IconSymbol name="xmark.circle.fill" size={18} color="#EF4444" />
                                        )}
                                    </View>
                                </View>
                                {usernameError ? (
                                    <ThemedText style={styles.errorHelperText}>
                                        {usernameError}
                                    </ThemedText>
                                ) : usernameStatus === 'available' ? (
                                    <ThemedText style={styles.successHelperText}>
                                        Username is available
                                    </ThemedText>
                                ) : null}
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={[styles.label, { color: secondaryText }]}>
                                    BIO
                                </ThemedText>
                                <TextInput
                                    style={[
                                        styles.input,
                                        styles.textArea,
                                        {
                                            color: textColor,
                                            borderColor: inputBorder,
                                            backgroundColor: surfaceColor,
                                        },
                                    ]}
                                    value={bio}
                                    onChangeText={setBio}
                                    multiline
                                    maxLength={150}
                                    numberOfLines={4}
                                    placeholder="Tell the community about yourself..."
                                    placeholderTextColor={secondaryText}
                                    textAlignVertical="top"
                                />
                                <ThemedText style={[styles.charCount, { color: secondaryText }]}>
                                    {bio.length}/150
                                </ThemedText>
                            </View>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    headerCircleBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    savePillBtn: {
        minWidth: 72,
        height: 38,
        paddingHorizontal: 16,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    savePillText: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    scrollContent: {
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
    },
    avatarSection: {
        alignItems: 'center',
        marginTop: 28,
        marginBottom: 28,
    },
    avatarWrapper: {
        position: 'relative',
    },
    uploadOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 48,
        backgroundColor: 'rgba(0,0,0,0.4)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarEditIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 3,
        alignItems: 'center',
        justifyContent: 'center',
    },
    changePhotoBtn: {
        marginTop: 12,
        minHeight: 36,
        justifyContent: 'center',
    },
    changePhotoText: {
        fontSize: 13.5,
        fontWeight: '700',
    },
    form: {
        paddingHorizontal: 18,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.8,
        marginBottom: 8,
        paddingLeft: 2,
    },
    input: {
        height: 48,
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 15,
        fontSize: 15,
        ...Platform.select({
            web: { outlineStyle: 'none' },
        }),
    } as any,
    usernameInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    atSymbol: {
        position: 'absolute',
        left: 15,
        zIndex: 1,
        fontSize: 15,
        fontWeight: '600',
    },
    usernameInput: {
        flex: 1,
        paddingLeft: 32,
        paddingRight: 40,
    },
    usernameStatusIcon: {
        position: 'absolute',
        right: 14,
        zIndex: 1,
    },
    errorHelperText: {
        color: '#EF4444',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 6,
        paddingLeft: 2,
    },
    successHelperText: {
        color: '#10B981',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 6,
        paddingLeft: 2,
    },
    textArea: {
        height: 110,
        paddingTop: 13,
        paddingBottom: 13,
    },
    charCount: {
        fontSize: 11.5,
        fontWeight: '500',
        textAlign: 'right',
        marginTop: 6,
    },
});
