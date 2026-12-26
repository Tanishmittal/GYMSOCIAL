import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { GymService } from '@/services/gym.service';
import { EventService } from '@/services/event.service';
import { FitnessService } from '@/services/fitness.service';
import { ArenaCreate } from '../ArenaCreate';

jest.mock('@/services/gym.service', () => ({ GymService: { listManagedGymSummaries: jest.fn() } }));
jest.mock('@/services/event.service', () => ({ EventService: { createEvent: jest.fn() } }));
jest.mock('@/services/fitness.service', () => ({ FitnessService: { createChallenge: jest.fn() } }));
jest.mock('@/hooks/use-theme-color', () => ({ useThemeColor: () => '#222' }));
jest.mock('@/elements/icon-symbol', () => ({ IconSymbol: 'Icon' }));
jest.mock('@/elements/themed-text', () => ({ ThemedText: 'Text' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('react-native', () => ({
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
    return nodes(root.container).find(n => n.type === 'Button' && (n.props.accessibilityLabel === label || text(n) === label));
}
const press = label => act(async () => { await button(label).props.onPress(); });
const type = (label, value) => act(async () => {
    nodes(root.container).find(n => n.type === 'Input' && n.props.accessibilityLabel === label).props.onChangeText(value);
});
async function open(gyms) {
    GymService.listManagedGymSummaries.mockResolvedValue({ data: gyms });
    await act(async () => { root.render(<ArenaCreate userId="user" onCreated={created} />); });
    await press('Create in Arena');
}

test('regular users can publish challenges and cannot select events', async () => {
    await open([]);
    expect(button('Create Event')).toBeUndefined();
    await press('Create Challenge');
    await type('Name', 'Daily run');
    await type('Duration in days', '0');
    await press('Publish challenge');
    expect(FitnessService.createChallenge).not.toHaveBeenCalled();
    await type('Duration in days', '7');
    FitnessService.createChallenge.mockResolvedValue({ data: 'id' });
    await press('Publish challenge');
    expect(FitnessService.createChallenge).toHaveBeenCalledWith('Daily run', '', 7, null);
    expect(created).toHaveBeenCalledWith('challenges');
});

test('owners must choose a gym and enter a valid date before event publication', async () => {
    await open([{ id: 'a', name: 'East' }, { id: 'b', name: 'West' }]);
    await press('Create Event');
    await type('Name', 'Meet');
    await press('Publish event');
    expect(text(root.container)).toContain('Select your gym');
    await press('West');
    await type('Start time', '2099-02-30 12:00');
    await press('Publish event');
    expect(EventService.createEvent).not.toHaveBeenCalled();
    await type('Start time', '2099-02-20 12:00');
    EventService.createEvent.mockResolvedValue({ data: { id: 'event' } });
    await press('Publish event');
    expect(EventService.createEvent).toHaveBeenCalledWith('b', expect.objectContaining({ title: 'Meet' }));
    expect(created).toHaveBeenCalledWith('events');
});
