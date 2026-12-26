import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AppShell } from '@/layouts/AppShell';
import { GymProfileContent } from '@/widgets/gym-profile/gym-profile-content';
import { GymProfileSkeleton } from '@/widgets/gym-profile/gym-profile-skeleton';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';
import { useGymProfilePage } from './useGymProfilePage';

export function GymProfilePage() {
    const { section } = useLocalSearchParams<{ section?: string }>();
    const isDark = useColorScheme() === 'dark';
    const { gymData, loading, error, refetch } = useGymProfilePage();
    const primaryColor = useThemeColor({}, 'primary');
    const surfaceColor = useThemeColor({}, 'card');
    const borderColor = useThemeColor({}, 'border');

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFill,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    if (loading && !gymData) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <GymProfileSkeleton />
            </AppShell>
        );
    }

    if (error && !gymData) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
                <View style={styles.centerContainer}>
                    <ThemedText style={styles.errorText}>
                        {error || 'Gym not found'}
                    </ThemedText>
                    <TouchableOpacity
                        onPress={refetch}
                        style={[styles.retryButton, { backgroundColor: surfaceColor, borderColor }]}
                    >
                        <ThemedText style={[styles.retryButtonText, { color: primaryColor }]}>
                            Try Again
                        </ThemedText>
                    </TouchableOpacity>
                </View>
            </AppShell>
        );
    }

    if (!gymData) {
        return null;
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true} background={backgroundLayer}>
            <GymProfileContent key={gymData.id} data={gymData} openMemberships={GYM_SUBSCRIPTIONS_ENABLED && section === 'memberships'} />
        </AppShell>
    );
}


const styles = StyleSheet.create({
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
        gap: 16,
    },
    errorText: {
        textAlign: 'center',
        color: '#FF6B6B',
        fontSize: 15,
        fontWeight: '600',
    },
    retryButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        marginTop: 8,
    },
    retryButtonText: {
        fontSize: 14,
        fontWeight: '700',
    },
});
