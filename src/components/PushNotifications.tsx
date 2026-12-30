import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { ThemedText } from '@/elements/themed-text';
import { IconSymbol } from '@/elements/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { settingsRowStyles } from './settings-row-styles';
import { useAuth } from '@/services/auth-context';
import { pushSupported, registerPush, unregisterPush } from '@/services/push-notifications';

const preference = (id: string) => 'push-enabled:' + id;

export function PushNotifications() {
    const { user } = useAuth();
    const router = useRouter();
    const handled = useRef<string | null>(null);
    useEffect(() => {
        if (!user || !pushSupported) return;
        let active = true;
        void AsyncStorage.getItem(preference(user.id)).then(enabled => {
            if (active && enabled === 'true') return registerPush(false);
        }).catch(() => undefined);
        const open = (response: Notifications.NotificationResponse) => {
            if (!active) return;
            const request = response.notification.request;
            if (handled.current === request.identifier) return;
            handled.current = request.identifier;
            const data = request.content.data ?? {};
            if (data.screen === 'chat' && typeof data.id === 'string' && /^[0-9a-f-]{36}$/i.test(data.id)) {
                router.push({ pathname: '/messages/[id]', params: { id: data.id } });
            } else if (data.screen === 'event' && typeof data.id === 'string' && /^[0-9a-f-]{36}$/i.test(data.id)) {
                router.push({ pathname: '/event/[id]', params: { id: data.id } });
            } else if (data.screen === 'notifications') router.push('/notifications');
        };
        const listener = Notifications.addNotificationResponseReceivedListener(open);
        void Notifications.getLastNotificationResponseAsync().then(response => {
            if (response) open(response);
        }).catch(() => undefined);
        return () => { active = false; listener.remove(); };
    }, [user?.id, router]); // eslint-disable-line react-hooks/exhaustive-deps
    return null;
}

export function PushSettings() {
    const { user } = useAuth();
    const secondary = useThemeColor({}, 'secondary');
    const card = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const [enabled, setEnabled] = useState(false);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (user) void AsyncStorage.getItem(preference(user.id)).then(v => setEnabled(v === 'true'));
    }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!user || !pushSupported) return null;
    const toggle = async (value: boolean) => {
        setBusy(true);
        try {
            if (value) {
                if (!await registerPush(true)) {
                    Alert.alert('Notifications disabled', 'Allow notifications in device settings to enable push.');
                    return;
                }
            } else await unregisterPush();
            await AsyncStorage.setItem(preference(user.id), String(value));
            setEnabled(value);
        } catch {
            Alert.alert('Could not update notifications', 'Please try again.');
        } finally { setBusy(false); }
    };
    return <View style={[settingsRowStyles.row, { borderBottomColor: border }]}>
        <View style={settingsRowStyles.rowLeft}>
            <View style={[settingsRowStyles.iconContainer, { backgroundColor: card }]}>
                <IconSymbol name="bell.fill" size={18} color={secondary} />
            </View>
            <ThemedText style={settingsRowStyles.label}>Push notifications</ThemedText>
        </View>
        <Switch accessibilityLabel="Push notifications" value={enabled} disabled={busy} onValueChange={toggle} />
    </View>;
}
