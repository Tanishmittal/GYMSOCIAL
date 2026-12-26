import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './client';

export const pushSupported = Platform.OS === 'android' || Platform.OS === 'ios';

if (pushSupported) {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
        }),
    });
}

export async function registerPush(requestPermission: boolean) {
    if (!pushSupported) return false;
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'GymSocial', importance: AndroidImportance.HIGH,
        });
    }
    let permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted' && requestPermission) {
        permission = await Notifications.requestPermissionsAsync();
    }
    if (permission.status !== 'granted') return false;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) throw new Error('Push project is not configured');
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc('register_push_device', { p_token: token });
    if (error) throw error;
    return true;
}

export async function unregisterPush() {
    if (!pushSupported) return;
    const permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const { error } = await supabase.rpc('unregister_push_device', { p_token: token });
    if (error) throw error;
}
