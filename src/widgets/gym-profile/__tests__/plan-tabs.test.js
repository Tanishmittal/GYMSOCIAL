import { expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { Alert } from 'react-native';
import { createRoot } from 'test-renderer';
import { GymService } from '@/services/gym.service';
import { PeopleTab } from '../people-tab';
import { GymProfileContent } from '../gym-profile-content';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), useFocusEffect: (fn) => require('react').useEffect(fn, [fn]) }));
jest.mock('expo-haptics', () => ({ ImpactFeedbackStyle: {}, impactAsync: async () => {} }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('react-native', () => ({
    View: 'View', StyleSheet: { create: x => x }, Platform: { OS: 'android' }, Alert: { alert: jest.fn() },
    FlatList: 'List', ActivityIndicator: 'Spinner', Modal: 'Modal', Pressable: 'Button',
    ScrollView: 'Scroll', TouchableOpacity: 'Button', TextInput: 'Input',
}));
jest.mock('@/elements/themed-text', () => ({ ThemedText: 'Text' }));
jest.mock('@/elements/icon-symbol', () => ({ IconSymbol: 'Icon' }));
jest.mock('@/elements/user-identity', () => ({ UserIdentity: 'Identity' }));
jest.mock('@/hooks/use-theme-color', () => ({ useThemeColor: () => '#222222' }));
jest.mock('@/services/client', () => ({ supabase: {} }));
jest.mock('@/services/auth-context', () => ({ useAuth: () => ({ user: { id: 'owner' } }) }));
jest.mock('@/services/gym.service', () => ({ GymService: {
    getOwnerProfile: jest.fn(),
    getFollowerCount: async () => ({ count: 0 }), isFollowingGym: async () => ({ isFollowing: false }),
    followGym: jest.fn(), unfollowGym: jest.fn(), requestToJoin: jest.fn(), updateGymPlan: jest.fn(), deleteGymPlan: jest.fn(),
} }));
jest.mock('@/utils/share', () => ({}));
jest.mock('@/widgets/shared/post-grid', () => ({ PostGrid: 'Grid' }));
jest.mock('../gym-events', () => ({ GymEvents: 'Events' }));
jest.mock('../staff-profile-picker', () => ({ StaffProfilePicker: 'StaffPicker' }));
jest.mock('../owner-member-dashboard', () => ({ OwnerMemberDashboard: 'BillingDashboard' }));
jest.mock('../community-tab', () => ({ CommunityTab: 'Community' }));
jest.mock('../overview-tab', () => ({ OverviewTab: 'Overview' }));
jest.mock('../gym-header', () => ({ GymHeader: 'Header' }));
jest.mock('@/elements/avatar', () => ({ Avatar: 'Avatar' }));
jest.mock('../reviews-section', () => ({ ReviewsSection: 'Reviews' }));
jest.mock('../facilities-tab', () => ({ FacilitiesTab: 'Facilities' }));

function renderedText(node) {
    return typeof node === 'string' ? node : node.children.map(renderedText).join(' ');
}

function nodes(node) {
    if (typeof node === 'string') return [];
    return [node, ...node.children.flatMap(nodes)];
}

test('visitors see a linked gym owner ahead of staff without increasing the staff count', async () => {
    const root = createRoot();
    GymService.getOwnerProfile.mockResolvedValueOnce({ full_name: 'Asha Rao', username: 'asha' });
    try {
        await act(async () => {
            root.render(<PeopleTab gymId="gym" ownerId="owner-id" isOwner={false}
                initialTrainers={["Harshit"]} members={[]} pendingRequests={[]} />);
        });
        expect(GymService.getOwnerProfile).toHaveBeenCalledWith('owner-id');
        expect(renderedText(root.container)).toMatch(/Coaches & Staff \(\s*1\s*\).*Asha Rao.*Owner.*Harshit.*Coach/);
        const link = nodes(root.container).find(n => n.props.accessibilityLabel === 'Open GymSocial profile for Asha Rao');
        link.props.onPress();
        expect(mockPush).toHaveBeenCalledWith({ pathname: '/user/[id]', params: { id: 'owner-id' } });
    } finally {
        await act(async () => root.unmount());
    }
});

test('the owner sees saved prices and deletions across tabs, including after a failed save', async () => {
    const root = createRoot();
    const data = { id: 'gym', name: 'Gym', isOwner: true, pricing: [
        { id: 'plan', title: 'Basic', price: '$100', period: 'month', features: [] },
    ] };
    const find = predicate => nodes(root.container).find(predicate);
    const press = label => act(async () => {
        const target = find(n => n.props.accessibilityLabel === label ||
            (n.type === 'Button' && n.children[0]?.children?.[0] === label));
        await target.props.onPress();
    });
    const price = () => find(n => n.props.placeholder === 'e.g. 49.99');
    try {
        await act(async () => { root.render(<GymProfileContent data={data} />); });
        expect(renderedText(root.container)).not.toMatch(/Manage subscribers|pending subscription|Subscribe/);
        await press('Plans');
        await press('Edit Basic');
        await act(async () => { price().props.onChangeText('125'); });
        GymService.updateGymPlan.mockResolvedValueOnce({ error: new Error('offline') }).mockResolvedValueOnce({ error: null });
        await press('Save Changes');
        expect(price().props.value).toBe('125');
        await press('Save Changes');
        expect(GymService.updateGymPlan).toHaveBeenLastCalledWith('plan', expect.objectContaining({ price: 125 }));
        await press('Overview');
        expect(find(n => n.type === 'Overview').props.plans[0].price).toBe('$125');
        await press('Community');
        expect(find(n => n.type === 'Community').props.plans[0].price).toBe('$125');
        await press('Plans');
        await press('Delete Basic');
        GymService.deleteGymPlan.mockResolvedValue({ error: null });
        await act(async () => { await Alert.alert.mock.calls.at(-1)[2].find(b => b.style === 'destructive').onPress(); });
        await press('Overview');
        expect(find(n => n.type === 'Overview').props.plans).toEqual([]);
    } finally {
        await act(async () => root.unmount());
    }
});

test('V1 visitors follow the gym and enquire without a subscription, including on a legacy link', async () => {
    const root = createRoot();
    const data = { id: 'gym', ownerId: 'gym-owner', name: 'Downtown', isOwner: false, pricing: [
        { id: 'plan', title: 'Basic', price: '$100', period: 'month', features: ['Showers'] },
    ] };
    const press = label => act(async () => {
        const target = nodes(root.container).find(n => n.props.accessibilityLabel === label ||
            (n.type === 'Button' && n.children.some(child => child.children?.[0] === label)));
        await target.props.onPress();
    });
    GymService.followGym.mockResolvedValue({ error: null });
    GymService.unfollowGym.mockResolvedValue({ error: null });
    try {
        await act(async () => { root.render(<GymProfileContent data={data} openMemberships />); });
        expect(renderedText(root.container)).not.toMatch(/Subscribe|Membership|subscription/);
        await press('Follow gym');
        expect(GymService.followGym).toHaveBeenCalledWith('gym');
        await press('Following');
        expect(GymService.unfollowGym).toHaveBeenCalledWith('gym');
        await press('Plans');
        expect(renderedText(root.container)).toContain('Showers');
        expect(renderedText(root.container)).not.toMatch(/Request subscription|Subscribed/);
        await press('Enquire about Basic');
        expect(mockPush).toHaveBeenCalledWith({ pathname: '/messages/[id]', params: {
            id: 'gym-owner', enquiry: expect.stringContaining('Basic plan at Downtown'),
        } });
        expect(GymService.requestToJoin).not.toHaveBeenCalled();
    } finally {
        await act(async () => root.unmount());
    }
});

test('staff management stays active while old requests, private roster and billing are hidden', async () => {
    const root = createRoot();
    try {
        for (const isOwner of [true, false]) {
            await act(async () => {
                root.render(<PeopleTab gymId="gym" isOwner={isOwner} initialTrainers={[]} isActiveSubscriber
                    members={[{ id: 'old-member' }]} pendingRequests={[{ id: 'old-request' }]} />);
            });
            expect(renderedText(root.container)).toContain('Coaches & Staff');
            if (isOwner) expect(renderedText(root.container)).toContain('Add Coach / Staff');
            expect(renderedText(root.container)).not.toMatch(/Subscribers|Subscription requests|Approve|Decline/);
            expect(nodes(root.container).some(n => n.type === 'BillingDashboard')).toBe(false);
        }
    } finally {
        await act(async () => root.unmount());
    }
});
