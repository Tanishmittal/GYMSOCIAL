import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { GymService } from '@/services/gym.service';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, TouchableOpacity, View } from 'react-native';

export function MyGymsPage() {
    const [gyms, setGyms] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const cardBg = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    useEffect(() => {
        loadGyms();
    }, []);

    const loadGyms = async () => {
        setLoading(true);
        const { data } = await GymService.getMyGyms();
        setGyms(data || []);
        setLoading(false);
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
            <TouchableOpacity
                onPress={() => router.push(`/create-gym?id=${item.id}`)}
                style={styles.editButton}
            >
                <ThemedText style={{ color: primaryColor, fontWeight: '600', fontSize: 13 }}>Edit</ThemedText>
            </TouchableOpacity>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <ThemedView style={[styles.container, styles.centered]}>
                <ActivityIndicator size="large" color={primaryColor} />
            </ThemedView>
        );
    }

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title="My Gyms" leftAction="back" />

            {gyms.length === 0 ? (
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
                    ListFooterComponent={() => (
                        <TouchableOpacity
                            style={[styles.addAnotherButton, { borderColor: primaryColor }]}
                            onPress={() => router.push('/business/landing')}
                        >
                            <IconSymbol name="plus" size={20} color={primaryColor} />
                            <ThemedText style={{ color: primaryColor, fontWeight: 'bold' }}>List Another Gym</ThemedText>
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
});
