import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const key = (userId: string, eventId: string) => `event-reminder:${userId}:${eventId}`;

export async function hasEventReminder(userId: string, eventId: string) {
    const storageKey = key(userId, eventId);
    const identifier = await AsyncStorage.getItem(storageKey);
    if (!identifier) return false;
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const exists = scheduled.some(notification => notification.identifier === identifier);
    if (!exists) await AsyncStorage.removeItem(storageKey);
    return exists;
}

export async function cancelEventReminder(userId: string, eventId: string) {
    const storageKey = key(userId, eventId);
    const identifier = await AsyncStorage.getItem(storageKey);
    if (identifier) await Notifications.cancelScheduledNotificationAsync(identifier);
    await AsyncStorage.removeItem(storageKey);
}

export async function scheduleEventReminder(userId: string, event: { id: string; title: string; startsAt: string }) {
    const time = new Date(event.startsAt).getTime() - 30 * 60 * 1000;
    if (time <= Date.now()) throw new Error('Reminders are available up to 30 minutes before the event.');
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') throw new Error('Reminders are available in the mobile app.');
    if (Platform.OS === 'android') {
        // eslint-disable-next-line import/namespace -- AndroidImportance is exported by expo-notifications
        await Notifications.setNotificationChannelAsync('default', { name: 'GymSocial', importance: Notifications.AndroidImportance.HIGH });
    }
    const permission = await Notifications.requestPermissionsAsync();
    if (permission.status !== 'granted') throw new Error('Enable notifications to set a reminder.');
    await cancelEventReminder(userId, event.id);
    const identifier = await Notifications.scheduleNotificationAsync({
        content: { title: 'Upcoming event', body: `${event.title} starts in 30 minutes.`, data: { screen: 'event', id: event.id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(time) },
    });
    try {
        await AsyncStorage.setItem(key(userId, event.id), identifier);
    } catch (error) {
        await Notifications.cancelScheduledNotificationAsync(identifier);
        throw error;
    }
}
