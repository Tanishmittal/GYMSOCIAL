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
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View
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
        stats,
        setStats,
        isPR,
        setIsPR,
        pickImage,
        takePhoto,
        handleSave,
        isLoading,
        uploadProgress,
        isSuccess,
        setIsSuccess,
        myGyms,
        selectedGymId,
        setSelectedGymId
    } = usePostPage();

    const { user } = useAuth();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const surfaceColor = useThemeColor({}, 'card');
    const primaryColor = useThemeColor({}, 'primary');

    const [showLocationInput, setShowLocationInput] = useState(false);
    const [showWorkoutInput, setShowWorkoutInput] = useState(false);
    const [taggedWorkout, setTaggedWorkout] = useState('');
    const [showPeopleInput, setShowPeopleInput] = useState(false);
    const [taggedPeople, setTaggedPeople] = useState('');
    const [isIdentityModalVisible, setIsIdentityModalVisible] = useState(false);

    // Get selected gym data if any
    const selectedGym = myGyms.find(g => g.id === selectedGymId);
    const displayAvatar = selectedGym ? (selectedGym.config?.logoUrl || selectedGym.image_url) : user?.user_metadata?.avatar_url;
    const displayName = selectedGym ? selectedGym.name : user?.user_metadata?.full_name || 'Me';

    const SettingRow = ({ icon, title, value, onPress, hasSwitch, switchValue, onSwitchChange }: any) => (
        <TouchableOpacity
            style={[styles.settingRow, { borderBottomColor: border }]}
            onPress={onPress}
            disabled={hasSwitch}
        >
            <View style={styles.settingLeft}>
                <View style={[styles.settingIcon, { backgroundColor: primaryColor + '10' }]}>
                    <IconSymbol name={icon} size={20} color={primaryColor} />
                </View>
                <ThemedText style={styles.settingTitle}>{title}</ThemedText>
            </View>
            <View style={styles.settingRight}>
                {hasSwitch ? (
                    <Switch
                        value={switchValue}
                        onValueChange={onSwitchChange}
                        trackColor={{ true: accentColor }}
                        thumbColor="#fff"
                    />
                ) : (
                    <>
                        {value && (
                            <ThemedText style={[styles.settingValue, { color: secondaryColor }]}>
                                {value}
                            </ThemedText>
                        )}
                        <IconSymbol name="chevron.right" size={16} color={secondaryColor} />
                    </>
                )}
            </View>
        </TouchableOpacity>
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
                        kind: 'primary'
                    } as any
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
                    {/* Identity Selector Area */}
                    {myGyms.length > 0 && (
                        <View style={styles.headerIdentityArea}>
                            <Pressable
                                style={[styles.identityPill, { backgroundColor: surfaceColor, borderColor: border }]}
                                onPress={() => setIsIdentityModalVisible(true)}
                            >
                                <Image
                                    source={{ uri: displayAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' }}
                                    style={styles.pillAvatar}
                                />
                                <View style={styles.pillTextContent}>
                                    <ThemedText style={styles.pillLabel}>Posting as</ThemedText>
                                    <ThemedText style={styles.pillName} numberOfLines={1}>{displayName}</ThemedText>
                                </View>
                                <IconSymbol name="chevron.down" size={14} color={secondaryColor} />
                            </Pressable>
                        </View>
                    )}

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
                            value={taggedWorkout || "Select Session"}
                            onPress={() => setShowWorkoutInput(!showWorkoutInput)}
                        />

                        {showWorkoutInput && (
                            <View style={[styles.inlineInput, { borderBottomColor: border }]}>
                                <TextInput
                                    style={[styles.smallInput, { color: textColor }]}
                                    placeholder="e.g. Heavy Leg Day / 5x5 Squats"
                                    placeholderTextColor={secondaryColor}
                                    value={taggedWorkout}
                                    onChangeText={setTaggedWorkout}
                                    autoFocus
                                />
                            </View>
                        )}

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
                            value={taggedPeople || "Add Friends"}
                            onPress={() => setShowPeopleInput(!showPeopleInput)}
                        />

                        {showPeopleInput && (
                            <View style={[styles.inlineInput, { borderBottomColor: border }]}>
                                <TextInput
                                    style={[styles.smallInput, { color: textColor }]}
                                    placeholder="e.g. @sarah @marcus"
                                    placeholderTextColor={secondaryColor}
                                    value={taggedPeople}
                                    onChangeText={setTaggedPeople}
                                    autoFocus
                                />
                            </View>
                        )}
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

            {/* Identity Selector Modal */}
            <Modal
                visible={isIdentityModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setIsIdentityModalVisible(false)}
            >
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setIsIdentityModalVisible(false)}
                >
                    <View style={[styles.modalContent, { backgroundColor: cardBg }]}>
                        <View style={[styles.modalHeader, { borderBottomColor: border }]}>
                            <ThemedText style={{ fontSize: 18, fontWeight: '700' }}>Post as...</ThemedText>
                        </View>

                        <Pressable
                            style={[styles.identityItem, !selectedGymId && styles.selectedIdentity]}
                            onPress={() => {
                                setSelectedGymId(null);
                                setIsIdentityModalVisible(false);
                            }}
                        >
                            <Image
                                source={{ uri: user?.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100' }}
                                style={styles.modalAvatar}
                            />
                            <ThemedText style={styles.identityItemName}>
                                {user?.user_metadata?.full_name || 'My Profile'} (Me)
                            </ThemedText>
                            {!selectedGymId && <IconSymbol name="checkmark" size={20} color={accentColor} />}
                        </Pressable>

                        {myGyms.map(gym => (
                            <Pressable
                                key={gym.id}
                                style={[styles.identityItem, selectedGymId === gym.id && styles.selectedIdentity]}
                                onPress={() => {
                                    setSelectedGymId(gym.id);
                                    setIsIdentityModalVisible(false);
                                }}
                            >
                                <Image
                                    source={{ uri: gym.config?.logoUrl || gym.image_url || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=100' }}
                                    style={styles.modalAvatar}
                                />
                                <ThemedText style={styles.identityItemName}>{gym.name}</ThemedText>
                                {selectedGymId === gym.id && <IconSymbol name="checkmark" size={20} color={accentColor} />}
                            </Pressable>
                        ))}
                    </View>
                </Pressable>
            </Modal>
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
        resizeMode: 'contain',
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
    identityWrapper: {
        alignItems: 'center',
        gap: 8,
    },
    identitySelector: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        borderWidth: 1,
        gap: 4,
    },
    identityName: {
        fontSize: 12,
        fontWeight: '600',
    },
    headerIdentityArea: {
        alignItems: 'center',
        paddingVertical: 16,
    },
    identityPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 30,
        borderWidth: 1,
        gap: 12,
        maxWidth: '85%',
    },
    pillAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    pillTextContent: {
        flexShrink: 1,
    },
    pillLabel: {
        fontSize: 10,
        opacity: 0.6,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    pillName: {
        fontSize: 14,
        fontWeight: '700',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 40,
        maxHeight: '80%',
    },
    modalHeader: {
        padding: 20,
        alignItems: 'center',
        borderBottomWidth: 1,
    },
    identityItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    selectedIdentity: {
        backgroundColor: 'rgba(0,0,0,0.05)',
    },
    modalAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    identityItemName: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
    },
});
