import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import React, { act } from 'react';
import { createRoot } from 'test-renderer';
import { AuthService } from '@/services/auth.service';
import { supabase } from '@/services/client';
import { AgreementNotice, CommunityRules } from '../CommunityRules';
import { OnboardingPage } from '../OnboardingPage';

jest.mock('@/services/auth.service', () => ({ AuthService: { acceptRules: jest.fn() } }));
jest.mock('@/services/client', () => ({ supabase: { auth: { signOut: jest.fn() } } }));
jest.mock('../useOnboardingPage', () => ({ useOnboardingPage: () => ({ isFormValid: false, loading: false }) }));
jest.mock('@/hooks/use-theme-color', () => ({ useThemeColor: () => '#FFFFFF' }));
jest.mock('@/elements/icon-symbol', () => ({ IconSymbol: 'Icon' }));
jest.mock('@/elements/themed-text', () => ({ ThemedText: 'Text' }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'Safe', useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));
jest.mock('react-native-reanimated', () => ({
    __esModule: true, default: { View: 'View' }, FadeInDown: { duration: () => 0 },
}));
jest.mock('react-native', () => ({
    Modal: 'Modal', ActivityIndicator: 'Loading', Alert: { alert: jest.fn() }, Image: 'Image', Keyboard: { dismiss: jest.fn() },
    KeyboardAvoidingView: 'Keyboard', Platform: { OS: 'android' }, ScrollView: 'Scroll',
    StyleSheet: { create: x => x }, Text: 'Text', TextInput: 'Input', TouchableOpacity: 'Button',
    TouchableWithoutFeedback: 'Touchable', View: 'View',
}));

let root;
beforeEach(() => { jest.resetAllMocks(); root = createRoot(); });
afterEach(async () => { await act(async () => root.unmount()); });

function buttons(node) {
    if (typeof node === 'string') return [];
    if (node.type === 'Button') return [node];
    return node.children.flatMap(buttons);
}

async function press(label) {
    const button = buttons(root.container).find(b => JSON.stringify(b.toJSON()).includes(label));
    expect(button).toBeDefined();
    expect(button.props.disabled).toBeFalsy();
    await act(async () => { await button.props.onPress(); });
}

test('incomplete onboarding allows signing out without submitting the form', async () => {
    supabase.auth.signOut.mockResolvedValue({ error: null });
    await act(async () => { root.render(<OnboardingPage />); });
    await press('Sign out');
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
});

test('existing users can read and close guidelines without accepting', async () => {
    const advance = jest.fn();
    await act(async () => { root.render(<AgreementNotice userId="member" onAccepted={advance} />); });
    expect(JSON.stringify(root.container.toJSON())).not.toContain('I agree');
    await press('Review and accept');
    expect(JSON.stringify(root.container.toJSON())).toContain('I agree');
    await press('Close');
    expect(JSON.stringify(root.container.toJSON())).not.toContain('I agree');
    expect(AuthService.acceptRules).not.toHaveBeenCalled();
    expect(advance).not.toHaveBeenCalled();
});

test('agreement only advances on an explicit, successfully saved acceptance', async () => {
    const advance = jest.fn();
    AuthService.acceptRules.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(undefined);
    await act(async () => { root.render(<CommunityRules userId="member" onAccepted={advance} />); });
    expect(AuthService.acceptRules).not.toHaveBeenCalled();
    await press('I agree');
    expect(advance).not.toHaveBeenCalled();
    expect(JSON.stringify(root.container.toJSON())).toContain('Could not save');
    await press('I agree');
    expect(AuthService.acceptRules).toHaveBeenCalledWith('member');
    expect(advance).toHaveBeenCalledTimes(1);
});
