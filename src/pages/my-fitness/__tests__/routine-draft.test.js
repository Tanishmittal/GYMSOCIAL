import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RoutineBuilder } from '../routine-builder/RoutineBuilder';

jest.mock('@react-native-async-storage/async-storage', () => ({
    getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn(),
}));
jest.mock('expo', () => ({ uuid: {} }));
jest.mock('@/services/fitness-tracking.service', () => ({}));
jest.mock('@/components/ExerciseMedia', () => ({ ExerciseMedia: 'Media' }));
jest.mock('../exercise-library/ExerciseLibrary', () => ({ ExerciseLibrary: 'Library' }));
jest.mock('@/elements/icon-symbol', () => ({ IconSymbol: 'Icon' }));
jest.mock('@/elements/themed-text', () => ({ ThemedText: 'Text' }));
jest.mock('@/hooks/use-theme-color', () => ({ useThemeColor: () => '#ffffff' }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0, top: 0 }) }));
jest.mock('react-native', () => ({
    ActivityIndicator: 'Loading', Alert: {}, KeyboardAvoidingView: 'Keyboard', Modal: 'Modal',
    Platform: { OS: 'android' }, Pressable: 'Button', ScrollView: 'Scroll', StyleSheet: { create: x => x },
    TextInput: 'Input', useColorScheme: () => 'light', View: 'View',
}));

let root;
beforeEach(() => {
    jest.clearAllMocks();
    root = createRoot();
});
afterEach(async () => { await act(async () => root.unmount()); });
async function open() {
    await act(async () => {
        root.render(<RoutineBuilder visible userId="user" onClose={jest.fn()} onSuccess={jest.fn()} />);
    });
}

test('opening waits for storage before writing and restores a named draft', async () => {
    let restore;
    AsyncStorage.getItem.mockReturnValueOnce(new Promise(resolve => { restore = resolve; }));
    await open();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    const draft = JSON.stringify({ routineName: 'Sunday', days: [{ id: '1', name: 'Legs', day_number: 1, exercises: [] }] });
    await act(async () => { restore(draft); });
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('@gymsocial_routine_split_draft_user', draft);
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
});

test('failed restoration never erases the stored draft', async () => {
    AsyncStorage.getItem.mockRejectedValueOnce(new Error('unavailable'));
    await open();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
});
