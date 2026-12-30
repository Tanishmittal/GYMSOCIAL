import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { GymService } from '@/services/gym.service';
import { EventService } from '@/services/event.service';
import { EventsCreate } from '../EventsCreate';

jest.mock('@/services/gym.service', () => ({ GymService: { listManagedGymSummaries: jest.fn() } }));
jest.mock('@/services/event.service', () => ({ EventService: { createEvent: jest.fn() } }));
jest.mock('@/hooks/use-theme-color', () => ({ useThemeColor: () => '#222' }));
jest.mock('@/elements/icon-symbol', () => ({ IconSymbol: 'Icon' }));
jest.mock('@/elements/media-image', () => ({ MediaImage: 'Image' }));
jest.mock('expo-image-picker', () => ({}));
jest.mock('@/services/storage.service', () => ({ StorageService: {} }));
jest.mock('@/elements/themed-text', () => ({ ThemedText: 'Text' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('react-native', () => ({
    Keyboard: { addListener: () => ({ remove: () => {} }), dismiss: () => {} },
    Alert: { alert: jest.fn() }, Image: 'Image',
    KeyboardAvoidingView: 'Keyboard', Modal: 'Modal', Platform: { OS: 'android' },
    Pressable: 'Button', ScrollView: 'Scroll', StyleSheet: { create: x => x }, TextInput: 'Input', View: 'View',
}));

let root;
const created = jest.fn();
beforeEach(() => { jest.resetAllMocks(); root = createRoot(); });
afterEach(async () => { await act(async () => root.unmount()); });
function nodes(n) { return typeof n === 'string' ? [] : [n, ...n.children.flatMap(nodes)]; }
function text(n) { return typeof n === 'string' ? n : n.children.map(text).join(''); }
function button(label) {
    return nodes(root.container).find(n => n.type === 'Button' && (
        n.props.accessibilityLabel === label || text(n) === label ||
        (n.props.accessibilityRole === 'radio' && text(n).endsWith(label))
    ));
}
const press = label => act(async () => { await button(label).props.onPress(); });
const type = (label, value) => act(async () => {
    nodes(root.container).find(n => n.type === 'Input' && n.props.accessibilityLabel === label).props.onChangeText(value);
});
async function open(gyms) {
    GymService.listManagedGymSummaries.mockResolvedValue({ data: gyms });
    await act(async () => { root.render(<EventsCreate userId="user" onCreated={created} />); });
    await press('Create Event');
}

test('regular users without managed gyms cannot publish events', async () => {
    await open([]);
    expect(button('Publish event')).toBeUndefined();
    expect(text(root.container)).toContain('Only gym owners and staff can publish events.');
});

test('owners must choose a gym and enter a valid capacity before event publication', async () => {
    await open([{ id: 'a', name: 'East' }, { id: 'b', name: 'West' }]);
    await type('Name', 'Meet');
    await press('Publish event');
    expect(text(root.container)).toContain('Select your gym');
    await press('West');
    await type('Max capacity', '10001');
    await press('Publish event');
    expect(EventService.createEvent).not.toHaveBeenCalled();
    expect(text(root.container)).toContain('Enter a max capacity between 1 and 10000.');
    await type('Max capacity', '30');
    await type('Duration in minutes', '60');
    EventService.createEvent.mockResolvedValue({ data: { id: 'event' } });
    await press('Publish event');
    expect(EventService.createEvent).toHaveBeenCalledWith('b', expect.objectContaining({ title: 'Meet', endsAt: expect.any(String) }));
    expect(created).toHaveBeenCalled();
});
