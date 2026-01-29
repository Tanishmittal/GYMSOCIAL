import { FITNESS_GOALS } from '@/constants/config';
import { IconSymbol } from '@/elements/icon-symbol';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image,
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
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnboardingPage } from './useOnboardingPage';

export function OnboardingPage() {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const isWeb = Platform.OS === 'web';

    const {
        step,
        setStep,
        loading,
        avatar,
        fullName,
        setFullName,
        username,
        checkUsername,
        selectedGoals,
        setSelectedGoals,
        handleNext,
    } = useOnboardingPage();

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <Animated.View entering={FadeIn} style={styles.stepContent}>
                        <Text style={styles.stepTitle}>Let's see that smile.</Text>
                        <View style={styles.avatarSection}>
                            <TouchableOpacity style={styles.avatarUpload}>
                                {avatar ? (
                                    <Image source={{ uri: avatar }} style={styles.avatarImage} />
                                ) : (
                                    <View style={styles.avatarPlaceholder}>
                                        <IconSymbol name="camera.fill" size={28} color="#000" />
                                    </View>
                                )}
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => setStep(2)} style={styles.skipLink}>
                                <Text style={styles.skipText}>Skip</Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                );
            case 2:
                return (
                    <Animated.View entering={FadeIn} style={styles.stepContent}>
                        <View style={styles.form}>
                            <View style={styles.inputContainer}>
                                <Text style={styles.label}>FULL NAME</Text>
                                <TextInput
                                    style={styles.input}
                                    value={fullName}
                                    onChangeText={setFullName}
                                    placeholder="Alex Johnson"
                                    placeholderTextColor="#CCC"
                                />
                            </View>
                            <View style={styles.inputContainer}>
                                <Text style={styles.label}>USERNAME</Text>
                                <TextInput
                                    style={styles.input}
                                    value={username}
                                    onChangeText={checkUsername}
                                    placeholder="alexj"
                                    placeholderTextColor="#CCC"
                                    autoCapitalize="none"
                                />
                            </View>
                        </View>
                    </Animated.View>
                );
            case 3:
                return (
                    <Animated.View entering={FadeIn} style={styles.stepContent}>
                        <Text style={styles.sectionHeader}>GOALS</Text>
                        <View style={styles.goalsGrid}>
                            {FITNESS_GOALS.slice(0, 12).map((goal) => {
                                const isSelected = selectedGoals.includes(goal.id);
                                return (
                                    <TouchableOpacity
                                        key={goal.id}
                                        style={[styles.goalChip, isSelected && styles.goalChipSelected]}
                                        onPress={() => {
                                            if (isSelected) setSelectedGoals(prev => prev.filter(id => id !== goal.id));
                                            else setSelectedGoals(prev => [...prev, goal.id]);
                                        }}
                                    >
                                        <Text style={styles.goalEmoji}>{goal.emoji}</Text>
                                        <Text style={[styles.goalLabel, isSelected && styles.goalLabelSelected]}>{goal.label}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </Animated.View>
                );
            default:
                return null;
        }
    };

    const safelyBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/');
        }
    };

    const mainContent = (
        <Animated.View entering={isWeb ? ZoomIn.duration(300) : FadeIn.duration(400)} style={isWeb ? styles.webModalCard : styles.mobileContent}>

            {/* Header Row */}
            <View style={[styles.headerRow, !isWeb && { paddingTop: insets.top + 10 }]}>
                {step > 1 ? (
                    <TouchableOpacity style={styles.navBtn} onPress={() => setStep(step - 1)}>
                        <IconSymbol name="chevron.left" size={24} color="#000" />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity style={styles.navBtn} onPress={safelyBack}>
                        <IconSymbol name="chevron.left" size={24} color="#000" />
                    </TouchableOpacity>
                )}

                <Text style={styles.headerTitle}>Setup {step}/3</Text>

                <View style={{ width: 44 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {renderStep()}
            </ScrollView>

            <View style={[styles.footer, !isWeb && { paddingBottom: insets.bottom + 20 }]}>
                <TouchableOpacity
                    style={styles.nextBtn}
                    onPress={handleNext}
                    disabled={loading || (step === 2 && !username)}
                >
                    {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.nextBtnText}>{step === 3 ? "Complete Profile" : "Continue"}</Text>}
                </TouchableOpacity>
            </View>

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
        <View style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                {mainContent}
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
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    mobileContent: {
        flex: 1,
        width: '100%',
    },
    webModalCard: {
        width: '90%',
        maxWidth: 500,
        backgroundColor: '#FFFFFF',
        borderRadius: 32,
        padding: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.2,
        shadowRadius: 40,
        elevation: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 20,
    },
    navBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: -10,
    },
    headerTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#999',
        letterSpacing: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: 40,
        gap: 20,
    },
    stepContent: {
        width: '100%',
        alignItems: 'center',
    },
    stepTitle: {
        fontSize: 32,
        fontWeight: '900',
        textAlign: 'center',
        width: '100%',
        color: '#000',
        letterSpacing: -1,
        marginBottom: 32,
    },
    avatarSection: {
        alignItems: 'center',
        gap: 20,
        width: '100%',
    },
    avatarUpload: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#F5F5F7',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#EEE',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
        borderRadius: 70,
    },
    avatarPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    skipLink: {
        padding: 12,
    },
    skipText: {
        color: '#999',
        fontSize: 15,
        fontWeight: '600',
    },
    form: {
        width: '100%',
        gap: 24,
    },
    inputContainer: {
        width: '100%',
        gap: 8,
    },
    label: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#999',
        letterSpacing: 1,
        alignSelf: 'flex-start',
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
    sectionHeader: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1.5,
        marginBottom: 16,
        color: '#999',
        alignSelf: 'center',
        textAlign: 'center',
        width: '100%',
    },
    goalsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        width: '100%',
    },
    goalChip: {
        paddingVertical: 12,
        paddingHorizontal: 18,
        borderRadius: 100,
        borderWidth: 1.5,
        borderColor: '#F5F5F7',
        backgroundColor: '#F5F5F7',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    goalChipSelected: {
        backgroundColor: '#000',
        borderColor: '#000',
    },
    goalEmoji: { fontSize: 16 },
    goalLabel: { fontSize: 14, fontWeight: '600', color: '#000' },
    goalLabelSelected: { color: '#FFF' },
    footer: {
        paddingHorizontal: 32,
        marginTop: 20,
    },
    nextBtn: {
        height: 60,
        backgroundColor: '#000',
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 5,
    },
    nextBtnText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
        letterSpacing: 0.5,
    }
});
