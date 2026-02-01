import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useAddReviewPage } from './useAddReviewPage';

export function AddReviewPage() {
    const {
        rating,
        setRating,
        content,
        setContent,
        handleSubmit,
        isLoading
    } = useAddReviewPage();

    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const accentColor = useThemeColor({}, 'accent');
    const primaryColor = useThemeColor({}, 'primary');

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <ScreenHeader
                title="Write a Review"
                leftAction="back"
            />

            <ScrollView style={styles.container} contentContainerStyle={styles.content}>
                <ThemedText style={styles.label}>How was your experience?</ThemedText>

                <View style={styles.ratingContainer}>
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Pressable key={star} onPress={() => setRating(star)} style={styles.star}>
                            <IconSymbol
                                name={star <= rating ? "star.fill" : "star"}
                                size={40}
                                color={star <= rating ? "#FFD700" : secondaryColor}
                            />
                        </Pressable>
                    ))}
                </View>

                <ThemedText style={styles.label}>Your Review</ThemedText>
                <View style={[styles.inputContainer, { backgroundColor: cardBg, borderColor: border }]}>
                    <TextInput
                        style={[styles.input, { color: textColor }]}
                        placeholder="Tell others about the equipment, atmosphere, or classes..."
                        placeholderTextColor={secondaryColor}
                        multiline
                        numberOfLines={6}
                        value={content}
                        onChangeText={setContent}
                        editable={!isLoading}
                    />
                </View>

                <Pressable
                    style={[styles.submitButton, { backgroundColor: primaryColor, opacity: isLoading ? 0.7 : 1 }]}
                    onPress={handleSubmit}
                    disabled={isLoading}
                >
                    <ThemedText style={styles.submitText}>
                        {isLoading ? 'Submitting...' : 'Submit Review'}
                    </ThemedText>
                </Pressable>
            </ScrollView>
        </AppShell>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 20,
        gap: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
    },
    ratingContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        paddingVertical: 10,
    },
    star: {
        padding: 8,
    },
    inputContainer: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        minHeight: 150,
    },
    input: {
        fontSize: 16,
        textAlignVertical: 'top',
    },
    submitButton: {
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 10,
    },
    submitText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: 'bold',
    }
});
