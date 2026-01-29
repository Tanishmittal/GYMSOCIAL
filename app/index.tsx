import { NativeLanding } from '@/components/landings/NativeLanding';
import SocialGlasshouse from '@/components/landings/glasshouse/LandingPage';
import React from 'react';
import { Platform } from 'react-native';

export default function Page() {
    if (Platform.OS !== 'web') {
        return <NativeLanding />;
    }
    return <SocialGlasshouse />;
}
