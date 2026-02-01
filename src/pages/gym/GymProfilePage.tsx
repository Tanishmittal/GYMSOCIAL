import { ThemedText } from '@/elements/themed-text';
import { AppShell } from '@/layouts/AppShell';
import { GymProfileContent } from '@/widgets/gym-profile/gym-profile-content';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useGymProfilePage } from './useGymProfilePage';

export function GymProfilePage() {
    const { gymData, loading, error } = useGymProfilePage();

    if (loading) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#4ECDC4" />
                </View>
            </AppShell>
        );
    }

    if (error || !gymData) {
        return (
            <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <ThemedText style={{ textAlign: 'center', color: '#FF6B6B' }}>
                        {error || 'Gym not found'}
                    </ThemedText>
                </View>
            </AppShell>
        );
    }

    return (
        <AppShell hideHeaderOnMobile={true} ignoreSafeArea={true}>
            <GymProfileContent data={gymData} />
        </AppShell>
    );
}
