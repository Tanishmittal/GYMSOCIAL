import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { supabase } from '@/services/client';
import { GymDraft, GymDraftService } from '@/services/gym-draft.service';
import { GymService } from '@/services/gym.service';
import { ScreenHeader } from '@/widgets/headers';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';

export function MyGymsPage() {
    const [gyms, setGyms] = useState<any[]>([]);
    const [drafts, setDrafts] = useState<GymDraft[]>([]);
    const [userId, setUserId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const [loadFailed, setLoadFailed] = useState(false);
    const request = useRef(0);
    const loadGyms = useCallback(async (showSpinner = true) => {
        if (showSpinner) setLoading(true);
        const current = ++request.current;
        try {
            const { data, error } = await GymService.getMyGyms();
            if (request.current !== current) return;
            if (error) throw error;
            setGyms(data || []);

            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setUserId(user.id);
                const savedDrafts = await GymDraftService.getAllDrafts(user.id);
                const meaningfulDrafts = savedDrafts.filter(d =>
                    Boolean(
                        d.data.name?.trim() ||
                        d.data.location?.trim() ||
                        d.data.headerUrl ||
                        d.data.logoUrl ||
                        d.data.gallery?.length ||
                        d.data.pricing?.length ||
                        d.data.trainers?.length ||
                        d.data.faqs?.length
                    )
                );
                if (request.current === current) setDrafts(meaningfulDrafts);
            }
            if (request.current === current) setLoadFailed(false);
        } catch {
            if (request.current === current) setLoadFailed(true);
        } finally {
            if (request.current === current) setLoading(false);
        }
    }, []);

    // Refresh whenever the screen gains focus so newly created/edited gyms and drafts show up
    const isFirstFocus = useRef(true);
    useFocusEffect(
        useCallback(() => {
            if (isFirstFocus.current) {
                isFirstFocus.current = false;
                loadGyms();
            } else {
                loadGyms(false);
            }
        }, [loadGyms])
    );

    const performDelete = async (gymId: string) => {
        setLoading(true);
        const { error } = await GymService.deleteGym(gymId);
        if (error) {
            if (Platform.OS === 'web') {
                window.alert("Failed to delete gym. Please try again.");
            } else {
                Alert.alert("Error", "Failed to delete gym. Please try again.");
            }
            setLoading(false);
        } else {
            loadGyms(); // Refresh list
        }
    };

    const handleDelete = (gymId: string) => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm("Are you sure you want to delete this gym?\n\nThis action cannot be undone.");
            if (confirmed) {
                performDelete(gymId);
            }
        } else {
            Alert.alert(
                "Delete Gym",
                "Are you sure you want to delete this gym? This action cannot be undone.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Delete",
                        style: "destructive",
                        onPress: () => performDelete(gymId)
                    }
                ]
            );
        }
    };

    const handleResumeDraft = (draft: GymDraft) => {
        router.push({
            pathname: '/create-gym',
            params: { draftId: draft.id },
        });
    };

    const handleDiscardDraft = (draft: GymDraft) => {
        const performDiscard = async () => {
            if (userId) {
                await GymDraftService.deleteDraft(userId, draft.id);
                setDrafts(prev => prev.filter(d => d.id !== draft.id));
            }
        };

        const draftName = draft.data.name?.trim() || 'this draft';
        if (Platform.OS === 'web') {
            if (window.confirm(`Discard "${draftName}"? Your unsaved progress will be permanently lost.`)) {
                performDiscard();
            }
        } else {
            Alert.alert(
                "Discard Draft",
                `Are you sure you want to discard "${draftName}"? Your unsaved progress will be permanently lost.`,
                [
                    { text: "Cancel", style: "cancel" },
                    { text: "Discard", style: "destructive", onPress: performDiscard },
                ]
            );
        }
    };

    const renderDraftCard = (draftItem: GymDraft) => {
        const stepName = draftItem.stepIndex === 0 ? 'Essentials' : draftItem.stepIndex === 1 ? 'Visuals' : 'Offerings & Team';
        const imageUri = draftItem.data.headerUrl || draftItem.data.logoUrl || draftItem.data.gallery?.[0] || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200';

        return (
            <View key={draftItem.id} style={[styles.draftCard, { backgroundColor: cardBg, borderColor: 'rgba(255,94,58,0.45)' }]}>
                <View style={styles.draftCardTopRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                        <View style={[styles.draftBadge, { backgroundColor: 'rgba(255,94,58,0.15)' }]}>
                            <ThemedText style={[styles.draftBadgeText, { color: primaryColor }]}>DRAFT</ThemedText>
                        </View>
                        <ThemedText style={[styles.draftStepText, { color: secondaryText }]} numberOfLines={1}>
                            {stepName} • Step {draftItem.stepIndex + 1} of 3
                        </ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={() => handleDiscardDraft(draftItem)}
                        style={styles.discardDraftBtn}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <IconSymbol name="trash" size={15} color="#FF3B30" />
                    </TouchableOpacity>
                </View>

                <View style={styles.draftCardMain}>
                    <Image source={{ uri: imageUri }} style={styles.gymImage} />
                    <View style={styles.gymInfo}>
                        <ThemedText style={styles.gymName} numberOfLines={1}>
                            {draftItem.data.name?.trim() || 'Untitled Gym'}
                        </ThemedText>
                        <ThemedText style={[styles.gymLocation, { color: secondaryText }]} numberOfLines={1}>
                            {draftItem.data.location?.trim() || 'Location not set yet'}
                        </ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={() => handleResumeDraft(draftItem)}
                        style={[styles.resumeButton, { backgroundColor: primaryColor }]}
                    >
                        <ThemedText style={[styles.resumeButtonText, { color: '#FFFFFF' }]}>
                            Resume
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    const renderGym = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.gymCard, { backgroundColor: cardBg, borderColor }]}
            onPress={() => router.push(`/gym/${item.id}`)}
        >
            <Image
                source={{ uri: item.image_url || 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200' }}
                style={styles.gymImage}
            />
            <View style={styles.gymInfo}>
                <ThemedText style={styles.gymName}>{item.name}</ThemedText>
                <ThemedText style={[styles.gymLocation, { color: secondaryText }]}>{item.address}</ThemedText>
            </View>
            <View style={styles.actionRow}>
                <TouchableOpacity
                    onPress={() => router.push(`/gym/${item.id}/edit` as any)}
                    style={styles.editButton}
                >
                    <ThemedText style={{ color: primaryColor, fontWeight: '600', fontSize: 13 }}>Edit</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => handleDelete(item.id)}
                    style={styles.deleteButton}
                >
                    <IconSymbol name="trash" size={16} color="#FF3B30" />
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color={primaryColor} />
            </ThemedView>
        );
    }

    const hasGyms = gyms.length > 0;
    const hasDrafts = drafts.length > 0;

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title="My Gyms" leftAction="back" />

            {loadFailed && (
                <TouchableOpacity accessibilityRole="button" onPress={() => loadGyms()} style={{ padding: 16 }}>
                    <ThemedText style={{ color: primaryColor }}>Could not refresh your gyms. Tap to retry.</ThemedText>
                </TouchableOpacity>
            )}
            {!hasGyms && !hasDrafts && loadFailed ? null : !hasGyms && !hasDrafts ? (
                <View style={[styles.emptyState, styles.centered]}>
                    <IconSymbol name="building.2" size={60} color={secondaryText} />
                    <ThemedText style={[styles.emptyTitle, { marginTop: 16 }]}>No Gyms Yet</ThemedText>
                    <ThemedText style={[styles.emptySubtitle, { color: secondaryText }]}>
                        Create your first gym listing to see it here
                    </ThemedText>
                    <TouchableOpacity
                        style={[styles.createButton, { backgroundColor: primaryColor }]}
                        onPress={() => router.push('/business/landing')}
                    >
                        <ThemedText style={styles.createButtonText}>List Your Gym</ThemedText>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={gyms}
                    keyExtractor={(item) => item.id}
                    renderItem={renderGym}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={() => (
                        hasDrafts ? (
                            <View style={{ marginBottom: 12, gap: 10 }}>
                                <ThemedText style={[styles.draftsSectionHeader, { color: secondaryText }]}>
                                    UNFINISHED DRAFTS ({drafts.length})
                                </ThemedText>
                                {drafts.map(d => renderDraftCard(d))}
                            </View>
                        ) : null
                    )}
                    ListEmptyComponent={() => (
                        hasDrafts ? (
                            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                                <ThemedText style={[styles.emptySubtitle, { color: secondaryText }]}>
                                    No published gyms yet. Resume a draft above to publish!
                                </ThemedText>
                            </View>
                        ) : null
                    )}
                    ListFooterComponent={() => (
                        <TouchableOpacity
                            style={[styles.addAnotherButton, { borderColor: primaryColor }]}
                            onPress={() => router.push('/business/landing')}
                        >
                            <IconSymbol name="plus" size={20} color={primaryColor} />
                            <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>
                                {hasGyms ? 'List Another Gym' : 'List a New Gym'}
                            </ThemedText>
                        </TouchableOpacity>
                    )}
                />
            )}
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        gap: 12,
    },
    gymCard: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        borderWidth: 1,
        padding: 12,
        gap: 12,
    },
    gymImage: {
        width: 64,
        height: 64,
        borderRadius: 12,
    },
    gymInfo: {
        flex: 1,
    },
    gymName: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    gymLocation: {
        fontSize: 13,
    },
    editButton: {
        padding: 10,
        backgroundColor: 'rgba(0,122,255,0.1)',
        borderRadius: 10,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    deleteButton: {
        padding: 10,
        backgroundColor: 'rgba(255, 59, 48, 0.1)',
        borderRadius: 10,
    },
    emptyState: {
        flex: 1,
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    emptySubtitle: {
        fontSize: 14,
        textAlign: 'center',
        marginTop: 8,
    },
    createButton: {
        marginTop: 24,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 24,
    },
    createButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 15,
    },
    addAnotherButton: {
        marginTop: 8,
        padding: 20,
        borderRadius: 16,
        borderWidth: 2,
        borderStyle: 'dashed',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    draftCard: {
        borderRadius: 16,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        padding: 14,
        gap: 12,
    },
    draftCardTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    draftBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    draftBadgeText: {
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    draftStepText: {
        fontSize: 12,
        fontWeight: '600',
        flex: 1,
    },
    discardDraftBtn: {
        padding: 4,
    },
    draftCardMain: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    resumeButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
    },
    resumeButtonText: {
        fontSize: 13,
        fontWeight: '700',
    },
    draftsSectionHeader: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
});
