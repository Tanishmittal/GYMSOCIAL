import { GYM_SUBSCRIPTIONS_ENABLED } from '@/domains/gym/subscriptions';
import { Redirect } from 'expo-router';
import { MyMembershipsPage } from '@/pages/my-memberships/MyMembershipsPage';

export default function MyMembershipsRoute() {
    if (!GYM_SUBSCRIPTIONS_ENABLED) return <Redirect href="/(tabs)/profile" />;
    return <MyMembershipsPage />;
}
