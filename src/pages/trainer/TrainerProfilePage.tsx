import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { ScreenHeader } from '@/widgets/headers';
import { ProfileInfo } from '@/widgets/profile/profile-info';
import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useTrainerProfilePage } from './useTrainerProfilePage';

export function TrainerProfilePage() {
    const { trainer, loading, handleFollow, handleBook } = useTrainerProfilePage();
    const accentColor = useThemeColor({}, 'accent');
    const secondaryColor = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const badgeText = useThemeColor({}, 'badgeText');
    const backgroundColor = useThemeColor({}, 'background');

    if (loading) {
        return (
            <ThemedView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color={accentColor} />
            </ThemedView>
        );
    }

    if (!trainer) {
        return (
            <ThemedView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ThemedText>Trainer not found</ThemedText>
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title={trainer.username || 'Trainer'} leftAction="back" />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <ProfileInfo
                    user={trainer}
                    isOwner={false}
                    onFollow={handleFollow}
                />

                <View style={styles.trainerMetaRow}>
                    <View style={styles.metaBadge}>
                        <IconSymbol name="star.fill" size={16} color="#FDB022" />
                        <ThemedText style={styles.metaBadgeText}>{trainer.rating || '5.0'} ({trainer.reviewCount || '0'})</ThemedText>
                    </View>
                    <View style={styles.metaBadge}>
                        <IconSymbol name="checkmark.seal.fill" size={16} color={accentColor} />
                        <ThemedText style={styles.metaBadgeText}>Verified Pro</ThemedText>
                    </View>
                </View>

                {/* Trainer Specific Sections */}
                {(trainer.specialties?.length > 0) && (
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>Specialties</ThemedText>
                        <View style={styles.tagContainer}>
                            {trainer.specialties.map((s: string) => (
                                <View key={s} style={[styles.tag, { backgroundColor: badgeBg }]}>
                                    <ThemedText style={[styles.tagText, { color: badgeText }]}>{s}</ThemedText>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {(trainer.certifications?.length > 0) && (
                    <View style={styles.section}>
                        <ThemedText style={styles.sectionTitle}>Certifications</ThemedText>
                        {trainer.certifications.map((cert: string) => (
                            <View key={cert} style={styles.certItem}>
                                <IconSymbol name="medal.fill" size={18} color={secondaryColor} />
                                <ThemedText style={styles.certText}>{cert}</ThemedText>
                            </View>
                        ))}
                    </View>
                )}

                {/* Actions */}
                <View style={styles.stickyActions}>
                    <TouchableOpacity
                        style={[styles.bookButton, { backgroundColor: accentColor }]}
                        onPress={handleBook}
                    >
                        <ThemedText style={styles.bookButtonText}>Book Consultation</ThemedText>
                    </TouchableOpacity>
                </View>
            </ScrollView>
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
    trainerMetaRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 12,
        marginBottom: 20,
    },
    metaBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
    },
    metaBadgeText: {
        fontSize: 13,
        fontWeight: '600',
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 12,
    },
    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tag: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
    },
    tagText: {
        fontSize: 13,
        fontWeight: '600',
    },
    certItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    certText: {
        fontSize: 14,
        fontWeight: '500',
    },
    stickyActions: {
        padding: 20,
        marginTop: 10,
    },
    bookButton: {
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    bookButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    }
});
