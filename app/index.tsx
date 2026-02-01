import { GlasshouseLandingPage, NativeLandingPage } from '@/pages/landing';
import React from 'react';
import { Platform } from 'react-native';

export default function Page() {
    if (Platform.OS !== 'web') {
        return <NativeLandingPage />;
    }
    return <GlasshouseLandingPage />;
}
