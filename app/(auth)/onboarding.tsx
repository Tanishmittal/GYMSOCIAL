import { AuthButton } from '@/components/ui/auth-button';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { StepIndicator } from '@/components/ui/step-indicator';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { DEFAULT_USER_TITLE, FITNESS_GOALS } from '@/constants/config';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function OnboardingScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useAuth();

    // Form State
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Step 1: Avatar
    const [avatar, setAvatar] = useState<string | null>(null);

    // Step 2: Profile Info
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [bio, setBio] = useState('');
    const [title, setTitle] = useState('');
    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);

    // Step 3: Goals
    const [isTrainer, setIsTrainer] = useState(false);
    const [selectedGoals, setSelectedGoals] = useState<string[]>([]);

    const textColor = useThemeColor({}, 'text');
    const secondaryText = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');


    const checkUsername = async (val: string) => {
        setUsername(val);
        if (val.length > 2) {
            const available = await AuthService.checkUsernameAvailable(val);
            setUsernameAvailable(available);
        } else {
            setUsernameAvailable(null);
        }
    };

    const handleNext = () => {
        if (step < 3) setStep(step + 1);
        else handleComplete();
    };

    const handleComplete = async () => {
        if (!user) return;
        setLoading(true);
        try {
            await AuthService.completeOnboarding(user.id, {
                full_name: fullName,
                username: username,
                avatar_url: avatar || undefined,
                bio: bio,
                title: title || DEFAULT_USER_TITLE,
                is_trainer: isTrainer
            });
            // Nav guard in RootLayout will pick up state change
        } catch (e) {
            console.error('Onboarding failed', e);
        } finally {
            setLoading(false);
        }
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <View style={styles.stepContent}>
                        <ThemedText style={styles.stepTitle}>Let's set up your profile</ThemedText>
                        <ThemedText style={[styles.stepSubtitle, { color: secondaryText }]}>
                            Adding a photo helps people recognize you.
                        </ThemedText>

                        <View style={styles.avatarSection}>
                            <TouchableOpacity style={[styles.avatarUpload, { backgroundColor: cardBg, borderColor }]}>
                                {avatar ? (
                                    <Image source={{ uri: avatar }} style={styles.avatarImage} />
                                ) : (
                                    <IconSymbol name="person.fill" size={60} color={secondaryText} />
                                )}
                                <View style={[styles.cameraIcon, { backgroundColor: accentColor }]}>
                                    <IconSymbol name="plus" size={20} color="#FFF" />
                                </View>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setStep(2)} style={styles.skipButton}>
                                <ThemedText style={[styles.skipText, { color: secondaryText }]}>Set up later</ThemedText>
                            </TouchableOpacity>
                        </View>
                    </View>
                );
            case 2:
                return (
                    <View style={styles.stepContent}>
                        <ThemedText style={styles.stepTitle}>About you</ThemedText>
                        <ThemedText style={[styles.stepSubtitle, { color: secondaryText }]}>
                            Tell the community who you are.
                        </ThemedText>

                        <View style={styles.form}>
                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>Full Name*</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor, backgroundColor: cardBg }]}
                                    value={fullName}
                                    onChangeText={setFullName}
                                    placeholder="Enter your name"
                                    placeholderTextColor={secondaryText}
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>Username*</ThemedText>
                                <View style={styles.usernameInputWrapper}>
                                    <ThemedText style={[styles.atSymbol, { color: secondaryText }]}>@</ThemedText>
                                    <TextInput
                                        style={[styles.input, styles.usernameInput, { color: textColor, borderColor, backgroundColor: cardBg }]}
                                        value={username}
                                        onChangeText={checkUsername}
                                        placeholder="username"
                                        placeholderTextColor={secondaryText}
                                        autoCapitalize="none"
                                    />
                                    {usernameAvailable !== null && (
                                        <IconSymbol
                                            name={usernameAvailable ? "checkmark.seal.fill" : "xmark"}
                                            size={20}
                                            color={usernameAvailable ? "#12B76A" : "#F04438"}
                                            style={styles.availableIcon}
                                        />
                                    )}
                                </View>
                            </View>

                            <View style={styles.inputGroup}>
                                <ThemedText style={styles.label}>Headline</ThemedText>
                                <TextInput
                                    style={[styles.input, { color: textColor, borderColor, backgroundColor: cardBg }]}
                                    value={title}
                                    onChangeText={setTitle}
                                    placeholder="e.g. Strength Athlete, Runner"
                                    placeholderTextColor={secondaryText}
                                />
                            </View>
                        </View>
                    </View>
                );
            case 3:
                return (
                    <View style={styles.stepContent}>
                        <ThemedText style={styles.stepTitle}>Goals & Role</ThemedText>
                        <ThemedText style={[styles.stepSubtitle, { color: secondaryText }]}>
                            What are you looking to achieve?
                        </ThemedText>

                        <View style={styles.roleCard}>
                            <View>
                                <ThemedText style={styles.roleLabel}>I'm a Fitness Trainer</ThemedText>
                                <ThemedText style={[styles.roleDesc, { color: secondaryText }]}>
                                    Get featured to athletes and manage clients.
                                </ThemedText>
                            </View>
                            <Switch
                                value={isTrainer}
                                onValueChange={setIsTrainer}
                                trackColor={{ false: borderColor, true: accentColor }}
                            />
                        </View>

                        <ThemedText style={[styles.sectionLabel, { color: secondaryText }]}>FITNESS GOALS</ThemedText>
                        <View style={styles.goalsGrid}>
                            {FITNESS_GOALS.map((goal) => {
                                const isSelected = selectedGoals.includes(goal.id);
                                return (
                                    <TouchableOpacity
                                        key={goal.id}
                                        style={[
                                            styles.goalChip,
                                            {
                                                backgroundColor: isSelected ? accentColor : cardBg,
                                                borderColor: isSelected ? accentColor : borderColor
                                            }
                                        ]}
                                        onPress={() => {
                                            if (isSelected) setSelectedGoals(prev => prev.filter(id => id !== goal.id));
                                            else setSelectedGoals(prev => [...prev, goal.id]);
                                        }}
                                    >
                                        <ThemedText style={styles.goalEmoji}>{goal.emoji}</ThemedText>
                                        <ThemedText style={[
                                            styles.goalLabel,
                                            { color: isSelected ? '#FFF' : textColor }
                                        ]}>
                                            {goal.label}
                                        </ThemedText>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>
                );
            default:
                return null;
        }
    };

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
                    <StepIndicator currentStep={step} totalSteps={3} />

                    {renderStep()}

                    <View style={styles.footer}>
                        <AuthButton
                            title={step === 3 ? "Complete Setup" : "Continue"}
                            onPress={handleNext}
                            loading={loading}
                            disabled={step === 2 && (!fullName || !username || usernameAvailable === false)}
                        />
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
        flexGrow: 1,
        paddingHorizontal: 24,
    },
    stepContent: {
        marginTop: 40,
        flex: 1,
    },
    stepTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    stepSubtitle: {
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 40,
    },
    avatarSection: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    avatarUpload: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 2,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 70,
    },
    cameraIcon: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 4,
        borderColor: '#FFF',
    },
    skipButton: {
        marginTop: 32,
        paddingVertical: 12,
        paddingHorizontal: 24,
    },
    skipText: {
        fontSize: 15,
        fontWeight: 'bold',
        textDecorationLine: 'underline',
    },
    form: {
        gap: 20,
    },
    inputGroup: {
        marginBottom: 8,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
    },
    input: {
        height: 56,
        borderRadius: 16,
        borderWidth: 1,
        paddingHorizontal: 16,
        fontSize: 16,
    },
    usernameInputWrapper: {
        position: 'relative',
        justifyContent: 'center',
    },
    atSymbol: {
        position: 'absolute',
        left: 16,
        fontSize: 16,
        fontWeight: '600',
        zIndex: 1,
    },
    usernameInput: {
        paddingLeft: 34,
    },
    availableIcon: {
        position: 'absolute',
        right: 16,
        zIndex: 1,
    },
    roleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 20,
        borderRadius: 16,
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
        marginBottom: 32,
    },
    roleLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    roleDesc: {
        fontSize: 13,
    },
    sectionLabel: {
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 1.5,
        marginBottom: 16,
    },
    goalsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    goalChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        borderWidth: 1,
        gap: 8,
        minWidth: '45%',
    },
    goalEmoji: {
        fontSize: 18,
    },
    goalLabel: {
        fontSize: 14,
        fontWeight: '600',
    },
    footer: {
        marginTop: 40,
        marginBottom: 20,
    }
});
