import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function EditProfileScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    // Mock initial data
    const [name, setName] = useState('Marcus Rivera');
    const [username, setUsername] = useState('marcus_lifts');
    const [title, setTitle] = useState('Certified Coach & Powerlifter');
    const [bio, setBio] = useState('Pushing limits every day at Iron Paradise. CPT & Nutrition Coach. Specialized in strength training and movement mechanics.');
    const [website, setWebsite] = useState('iron-paradise.com');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardColor = useThemeColor({}, 'card');
    const textColor = useThemeColor({}, 'text');
    const borderColor = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const handleSave = () => {
        // In a real app, save to Supabase here
        router.back();
    };

    return (
        <ThemedView style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top, borderBottomColor: borderColor }]}>
                <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
                    <ThemedText style={{ color: secondaryText }}>Cancel</ThemedText>
                </TouchableOpacity>
                <ThemedText style={styles.headerTitle}>Edit Profile</ThemedText>
                <TouchableOpacity onPress={handleSave} style={styles.headerButton}>
                    <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>Save</ThemedText>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    {/* Avatar Selection */}
                    <View style={styles.avatarSection}>
                        <View style={styles.avatarWrapper}>
                            <Image
                                source={{ uri: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400' }}
                                style={styles.avatar}
                            />
                            <TouchableOpacity style={[styles.avatarEditIcon, { backgroundColor: primaryColor }]}>
                                <Ionicons name="camera" size={20} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity style={styles.changePhotoBtn}>
                            <ThemedText style={{ color: primaryColor, fontWeight: '600' }}>Change Profile Photo</ThemedText>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
    },
    headerButton: {
        width: 60,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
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
    }
});
