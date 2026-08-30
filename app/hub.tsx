import { useNavigation } from '@/ui-state/navigation-context';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';

export default function HubRoute() {
    const { setHubOpen } = useNavigation();
    const router = useRouter();

    useEffect(() => {
        setHubOpen(true);
        if (router.canGoBack()) {
            router.back();
        }
    }, [router, setHubOpen]);

    return <View style={{ flex: 1, backgroundColor: 'transparent' }} />;
}
