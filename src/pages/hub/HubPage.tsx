import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { HubTile } from './_widgets/HubTile';
import { useHubPage } from './useHubPage';

export function HubPage() {
    const router = useRouter();
    const { width, height } = useWindowDimensions();
    const isDesktop = width >= 1024;
    const cardColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');
    const primaryColor = useThemeColor({}, 'primary');
    const secondaryText = useThemeColor({}, 'secondary');

    const { hasGyms, gymCount, nextEventId, loading } = useHubPage();

    return (
        <View style={styles.overlay}>
            <TouchableOpacity
                style={StyleSheet.absoluteFill}
                onPress={() => router.back()}
                activeOpacity={1}
            />

            <View style={[
                styles.popupContainer,
                { backgroundColor: cardColor, maxHeight: height * 0.85 },
                isDesktop && { maxWidth: 600, alignSelf: 'center', borderRadius: 24, marginBottom: 'auto', marginTop: 'auto' }
            ]}>
                <View style={styles.header}>
                    <View>
                        <ThemedText type="title" style={styles.headerTitle}>Creator Hub</ThemedText>
                        <ThemedText style={{ color: secondaryText }}>Explore more from GymSocial</ThemedText>
                    </View>
                    <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
                        <IconSymbol name="xmark" size={24} color={secondaryText} />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                >
                    <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
                        <ThemedText type="defaultSemiBold" style={styles.tileTitle}>Business & Gyms</ThemedText>
                        {loading ? (
                            <View style={[styles.tile, { backgroundColor: cardColor, borderColor, opacity: 0.5 }]}>
                                <ActivityIndicator size="small" color={primaryColor} />
                                <ThemedText style={{ color: secondaryText }}>Checking business status...</ThemedText>
                            </View>
                        ) : (
                            <HubTile
                                icon="building.2.fill"
                                title={hasGyms ? "Manage Gym Profiles" : "List Your Gym"}
                                subtitle={hasGyms ? `You manage ${gymCount} gym${gymCount === 1 ? '' : 's'}` : "Create a page for your facility"}
                                onPress={() => {
                                    router.back();
                                    router.push(hasGyms ? '/my-gyms' : '/business/landing');
                                }}
                                style={isDesktop ? styles.desktopTile : null}
                            />
                        )}

                        <HubTile
                            icon="checkmark.circle.fill"
                            title="Get Verified as Trainer"
                            subtitle="Verify your trainer profile"
                            onPress={() => {
                                router.back();
                                router.push('/business/trainer-landing');
                            }}
                            style={isDesktop ? styles.desktopTile : null}
                        />
                        <ThemedText type="defaultSemiBold" style={styles.tileTitle}>More</ThemedText>
                        <HubTile
                            icon="book.fill"
                            title="Learn"
                            subtitle="Guides, Tips & Wiki"
                            onPress={() => {
                                router.back();
                                router.push('/(tabs)/my-fitness');
                            }}
                            style={isDesktop ? styles.desktopTile : null}
                        />

                        <HubTile
                            icon="bag.fill"
                            title="Marketplace"
                            subtitle="Gear, Supplements & More"
                            onPress={() => {
                                Alert.alert('Marketplace', 'GymSocial Marketplace is launching soon!');
                            }}
                            style={isDesktop ? styles.desktopTile : null}
                        />

                        <HubTile
                            icon="calendar"
                            title="Events"
                            subtitle="Competitions & Meetups"
                            onPress={() => {
                                router.back();
                                router.push({ pathname: '/event/[id]', params: { id: nextEventId || '1' } });
                            }}
                            style={isDesktop ? styles.desktopTile : null}
                        />
                    </View>
                </ScrollView>
            </View>
        </View>
    );
}
const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    popupContainer: {
        width: '100%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        overflow: 'hidden',
        paddingBottom: 20,
    },
    header: {
        paddingHorizontal: 20,
        paddingTop: 20,
        marginBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    closeButton: {
        padding: 8,
        marginRight: -8,
        marginTop: -4,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
    },
    content: {
        paddingBottom: 40,
    },
    grid: {
        gap: 12,
        paddingHorizontal: 16,
    },
    gridDesktop: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    desktopTile: {
        width: '48%',
    },
    tile: {
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    tileTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 12,
        marginBottom: 4,
    }
});
