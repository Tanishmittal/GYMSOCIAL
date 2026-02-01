import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useEditProfilePage } from './useEditProfilePage';

export function EditProfilePage() {
    const {
        name,
        setName,
        username,
        setUsername,
        title,
        setTitle,
        bio,
        setBio,
        website,
        setWebsite,
        avatarUrl,
        specialties,
        setSpecialties,
        certifications,
        setCertifications,
        loading,
        isUploading,
        pickImage,
        handleSave,
        handleCancel,
    } = useEditProfilePage();

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader
                title="Edit Profile"
                leftAction={{ icon: 'xmark', onPress: handleCancel }}
                rightActions={[
                    {
                        label: loading ? '...' : 'Save',
                        onPress: handleSave,
                        kind: 'primary',
                    }
                ]}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* Avatar Selection */}
                    <View style={styles.avatarSection}>
                        <View style={styles.avatarWrapper}>
                            <Image
                                source={{ uri: avatarUrl || 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400' }}
                                style={[styles.avatar, isUploading && { opacity: 0.6 }]}
                            />
                            {isUploading && (
                                <View style={styles.uploadOverlay}>
                                    <ActivityIndicator size="small" color="#FFF" />
                                </View>
                            )}
                            <TouchableOpacity
                                style={[styles.avatarEditIcon, { backgroundColor: primaryColor }]}
                                onPress={pickImage}
                                disabled={isUploading}
                            >
                                <IconSymbol name="camera.fill" size={20} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity
                            style={styles.changePhotoBtn}
                            onPress={pickImage}
                            disabled={isUploading}
                        >
                            <ThemedText style={{ color: primaryColor, fontWeight: '600' }}>
                                {isUploading ? 'Uploading...' : 'Change Profile Photo'}
                            </ThemedText>
                        </TouchableOpacity>
                    </View>

                    {/* Form Fields */}
                    <View style={styles.form}>
                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Name</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                value={name}
                                onChangeText={setName}
                                placeholder="Your Name"
                                placeholderTextColor="#98A2B3"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Username</ThemedText>
                            <View style={styles.usernameInputWrapper}>
                                <ThemedText style={[styles.atSymbol, { color: secondaryText }]}>@</ThemedText>
                                <TextInput
                                    style={[styles.input, styles.usernameInput, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                    placeholder="username"
                                    placeholderTextColor="#98A2B3"
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Headline</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Coach, Athlete, etc."
                                placeholderTextColor="#98A2B3"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Bio</ThemedText>
                            <TextInput
                                style={[styles.input, styles.textArea, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                value={bio}
                                onChangeText={setBio}
                                multiline
                                numberOfLines={4}
                                placeholder="Tell the community about yourself..."
                                placeholderTextColor="#98A2B3"
                                textAlignVertical="top"
                            />
                            <ThemedText style={[styles.charCount, { color: secondaryText }]}>
                                {bio.length}/150
                            </ThemedText>
                        </View>

                        <View style={styles.inputGroup}>
                            <ThemedText style={styles.label}>Website</ThemedText>
                            <TextInput
                                style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                value={website}
                                onChangeText={setWebsite}
                                placeholder="yourlink.com"
                                placeholderTextColor="#98A2B3"
                                autoCapitalize="none"
                                keyboardType="url"
                            />
                        </View>

                        {/* Trainer Professional Info */}
                        {true && ( // In a real app check isTrainer, but for testing we show if trainer
                            <>
                                <View style={styles.divider} />
                                <ThemedText style={styles.sectionHeader}>PROFESSIONAL INFO</ThemedText>

                                <View style={styles.inputGroup}>
                                    <ThemedText style={styles.label}>Specialties (comma separated)</ThemedText>
                                    <TextInput
                                        style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                        value={specialties.join(', ')}
                                        onChangeText={(text) => setSpecialties(text.split(',').map(s => s.trim()).filter(s => s !== ''))}
                                        placeholder="Hypertrophy, Powerlifting, etc."
                                        placeholderTextColor="#98A2B3"
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <ThemedText style={styles.label}>Certifications (comma separated)</ThemedText>
                                    <TextInput
                                        style={[styles.input, { color: textColor, borderColor, backgroundColor: cardColor }]}
                                        value={certifications.join(', ')}
                                        onChangeText={(text) => setCertifications(text.split(',').map(s => s.trim()).filter(s => s !== ''))}
                                        placeholder="NASM-CPT, CSCS, etc."
                                        placeholderTextColor="#98A2B3"
                                    />
                                </View>
                            </>
                        )}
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
        paddingBottom: 40,
    },
    avatarSection: {
        alignItems: 'center',
        marginTop: 32,
        marginBottom: 24,
    },
    avatarWrapper: {
        position: 'relative',
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
    },
    uploadOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: 50,
        backgroundColor: 'rgba(0,0,0,0.3)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarEditIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: '#FFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    changePhotoBtn: {
        marginTop: 12,
    },
    form: {
        paddingHorizontal: 20,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    input: {
        height: 48,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 16,
        fontSize: 16,
    },
    usernameInputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    atSymbol: {
        position: 'absolute',
        left: 16,
        zIndex: 1,
        fontSize: 16,
    },
    usernameInput: {
        flex: 1,
        paddingLeft: 36,
    },
    textArea: {
        height: 100,
        paddingTop: 12,
        paddingBottom: 12,
    },
    charCount: {
        fontSize: 12,
        textAlign: 'right',
        marginTop: 4,
    },
    divider: {
        height: 1,
        backgroundColor: '#EAECF0',
        marginVertical: 24,
    },
    sectionHeader: {
        fontSize: 12,
        fontWeight: '800',
        color: '#667085',
        marginBottom: 20,
        letterSpacing: 1,
    }
});
