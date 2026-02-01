import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { useAuth } from '@/services/auth-context';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    View,
} from 'react-native';
import { usePostPage } from './usePostPage';

export function PostPage() {
    const router = useRouter();
    const {
        caption,
        setCaption,
        image,
        setImage,
        location,
        setLocation,
        isPR,
        setIsPR,
        pickImage,
        takePhoto,
        handleSave,
        isLoading,
        uploadProgress,
        isSuccess,
        setIsSuccess
    } = usePostPage();

    const { user } = useAuth();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const surfaceColor = useThemeColor({}, 'surface');

    const [showLocationInput, setShowLocationInput] = useState(false);

    const SettingRow = ({ icon, title, value, onPress, hasSwitch, switchValue, onSwitchChange }: any) => (
        <Pressable
            style={[styles.settingRow, { borderBottomColor: border }]}
            onPress={onPress}
            disabled={hasSwitch}
        >
            <View style={styles.settingLeft}>
                <View style={[styles.settingIcon, { backgroundColor: surfaceColor }]}>
                    <IconSymbol name={icon} size={20} color={accentColor} />
                </View>
                <ThemedText style={styles.settingTitle}>{title}</ThemedText>
            </View>
            <View style={styles.settingRight}>
                {hasSwitch ? (
                    <Switch
                        value={switchValue}
                        onValueChange={onSwitchChange}
                        trackColor={{ false: border, true: accentColor }}
                        thumbColor="#fff"
                    />
                ) : (
                    <>
                        <ThemedText style={[styles.settingValue, { color: secondaryColor }]}>
                            {value || (onPress ? 'Add' : '')}
                        </ThemedText>
                        {onPress && <IconSymbol name="chevron.right" size={16} color={secondaryColor} />}
                    </>
                )}
            </View>
        </Pressable>
    );

    return (
        <AppShell hideHeaderOnMobile={true} rightSidebar={null} ignoreSafeArea={true}>
            <ScreenHeader
                title="New Post"
                leftAction="close"
                rightActions={[
                    {
                        label: isLoading ? `${Math.round(uploadProgress * 100)}%` : 'Share',
                        onPress: handleSave,
                        kind: 'primary',
                        disabled: isLoading
                    }
                ]}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    style={styles.container}
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Media Selection Area */}
                    <View style={styles.mediaContainer}>
                        {image ? (
                            <View style={styles.previewWrapper}>
                                <Image source={{ uri: image }} style={styles.previewImage} />
                                <View style={styles.mediaOverlay}>
                                    <Pressable style={styles.mediaActionBtn} onPress={pickImage}>
                                        <IconSymbol name="photo.on.rectangle.angled" size={18} color="#fff" />
                                        <ThemedText style={styles.mediaActionText}>Change</ThemedText>
                                    </Pressable>
                                    <Pressable style={[styles.mediaActionBtn, styles.dangerBtn]} onPress={() => setImage(null)}>
                                        <IconSymbol name="trash.fill" size={18} color="#fff" />
                                    </Pressable>
                                </View>
                            </View>
                        ) : (
                            <Pressable
                                style={[styles.placeholderContainer, { backgroundColor: surfaceColor, borderColor: border }]}
                                onPress={pickImage}
                            >
                                <View style={[styles.plusCircle, { backgroundColor: accentColor }]}>
                                    <IconSymbol name="plus" size={32} color="#fff" />
                                </View>
                                <ThemedText style={styles.placeholderTitle}>Add Photos or Videos</ThemedText>
                                <ThemedText style={[styles.placeholderSubtitle, { color: secondaryColor }]}>
                                    Share your progress with the community
                                </ThemedText>
                                <View style={styles.mediaOptions}>
                                    <Pressable style={[styles.miniAction, { backgroundColor: cardBg }]} onPress={pickImage}>
                                        <IconSymbol name="photo.fill" size={16} color={accentColor} />
                                        <ThemedText style={styles.miniActionText}>Library</ThemedText>
                                    </Pressable>
                                    <Pressable style={[styles.miniAction, { backgroundColor: cardBg }]} onPress={takePhoto}>
                                        <IconSymbol name="camera.fill" size={16} color={accentColor} />
                                        <ThemedText style={styles.miniActionText}>Camera</ThemedText>
                                    </Pressable>
                                </View>
                            </Pressable>
                        )}
                    </View>

                    {/* Caption Section */}
                    <View style={[styles.captionSection, { borderBottomColor: border }]}>
                        <Image
                            source={{ uri: user?.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' }}
                            style={styles.userAvatar}
                        />
                        <TextInput
                            style={[styles.captionInput, { color: textColor }]}
                            placeholder="Write a caption..."
                            placeholderTextColor={secondaryColor}
                            multiline
                            value={caption}
                            onChangeText={setCaption}
                            editable={!isLoading}
                        />
                    </View>

                    {/* Settings List */}
                    <View style={styles.settingsSection}>
                        <SettingRow
                            icon="location.fill"
                            title="Add Location"
                            value={location}
                            onPress={() => setShowLocationInput(!showLocationInput)}
                        />

                        {showLocationInput && (
                            <View style={[styles.inlineInput, { borderBottomColor: border }]}>
                                <TextInput
                                    style={[styles.smallInput, { color: textColor }]}
                                    placeholder="Where are you? (e.g. Golds Gym)"
                                    placeholderTextColor={secondaryColor}
                                    value={location}
                                    onChangeText={setLocation}
                                    autoFocus
                                />
                            </View>
                        )}

                        <SettingRow
                            icon="dumbbell.fill"
                            title="Tag Workout"
                            value="Select Session"
                            onPress={() => { }}
                        />

                        <SettingRow
                            icon="star.fill"
                            title="Mark as PR"
                            hasSwitch={true}
                            switchValue={isPR}
                            onSwitchChange={setIsPR}
                        />

                        <SettingRow
                            icon="person.2.fill"
                            title="Tag People"
                            onPress={() => { }}
                        />
                    </View>

                    {isLoading && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color={accentColor} />
                            <ThemedText style={styles.loadingText}>
                                {uploadProgress < 1 ? 'Uploading Media...' : 'Creating Post...'}
                            </ThemedText>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Success Overlay */}
            {isSuccess && (
                <View style={[StyleSheet.absoluteFill, styles.successWrapper]}>
                    <View style={[styles.successCard, { backgroundColor: cardBg, borderColor: border }]}>
                        <View style={[styles.successIconContainer, { backgroundColor: accentColor }]}>
                            <IconSymbol name="checkmark" size={40} color="#fff" />
                        </View>
                        <ThemedText type="title" style={styles.successTitle}>Post Shared!</ThemedText>
                        <ThemedText style={[styles.successSubtitle, { color: secondaryColor }]}>
                            Your progress has been shared with the community.
                        </ThemedText>
                        <Pressable
                            style={[styles.doneButton, { backgroundColor: accentColor }]}
                            onPress={() => {
                                setIsSuccess(false);
                                router.push('/(tabs)');
                            }}
                        >
                            <ThemedText style={styles.doneButtonText}>Done</ThemedText>
                        </Pressable>
                    </View>
                </View>
            )}
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        paddingBottom: 40,
    },
    mediaContainer: {
        width: '100%',
        aspectRatio: 1,
        padding: 16,
    },
    previewWrapper: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
    },
    previewImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    mediaOverlay: {
        position: 'absolute',
        bottom: 12,
        left: 12,
        right: 12,
        flexDirection: 'row',
        gap: 8,
    },
    mediaActionBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 6,
    },
    dangerBtn: {
        backgroundColor: 'rgba(255,59,48,0.7)',
        paddingHorizontal: 12,
    },
    mediaActionText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
    },
    placeholderContainer: {
        flex: 1,
        borderRadius: 20,
        borderWidth: 2,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    plusCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    placeholderTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 8,
    },
    placeholderSubtitle: {
        fontSize: 14,
        textAlign: 'center',
        marginBottom: 24,
    },
    mediaOptions: {
        flexDirection: 'row',
        gap: 12,
    },
    miniAction: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        gap: 8,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    miniActionText: {
        fontSize: 14,
        fontWeight: '600',
    },
    captionSection: {
        flexDirection: 'row',
        padding: 20,
        gap: 16,
        borderBottomWidth: 1,
    },
    userAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
    },
    captionInput: {
        flex: 1,
        fontSize: 16,
        paddingTop: 8,
        lineHeight: 22,
        minHeight: 100,
    },
    settingsSection: {
        paddingHorizontal: 20,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    settingIcon: {
        width: 36,
        height: 36,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    settingRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    settingValue: {
        fontSize: 14,
    },
    inlineInput: {
        paddingVertical: 12,
        paddingLeft: 48,
        borderBottomWidth: 1,
    },
    smallInput: {
        fontSize: 15,
        padding: 0,
    },
    loadingOverlay: {
        marginTop: 40,
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
        fontWeight: '600',
    },
    successWrapper: {
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        zIndex: 1000,
    },
    successCard: {
        width: '100%',
        maxWidth: 340,
        padding: 32,
        borderRadius: 24,
        alignItems: 'center',
        borderWidth: 1,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.2,
                shadowRadius: 20,
            },
            android: {
                elevation: 10,
            },
        }),
    },
    successIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    successTitle: {
        fontSize: 24,
        fontWeight: '900',
        marginBottom: 8,
        textAlign: 'center',
    },
    successSubtitle: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 32,
    },
    doneButton: {
        width: '100%',
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
    },
    doneButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
