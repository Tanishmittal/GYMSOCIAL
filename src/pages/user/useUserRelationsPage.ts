import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

export function useUserRelationsPage() {
    const { type = 'followers', username = 'User' } = useLocalSearchParams<{ type: string; username: string }>();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState(type);

    return {
        type,
        username,
        activeTab,
        setActiveTab,
        handleBack: () => router.back(),
    };
}
