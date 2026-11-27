import { ProfilePage } from '@/pages/profile';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export function UserProfilePage() {
    const { id } = useLocalSearchParams();
    const targetUserId = (Array.isArray(id) ? id[0] : id) || '';

    return <ProfilePage targetUserId={targetUserId} isTabMode={false} />;
}
