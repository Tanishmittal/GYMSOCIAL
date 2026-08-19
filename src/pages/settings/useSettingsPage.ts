import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const SETTINGS_KEY = 'user_app_settings_v1';

export function useSettingsPage() {
    const [isPrivate, setIsPrivateState] = useState(false);
    const [likesEnabled, setLikesEnabledState] = useState(true);
    const [followsEnabled, setFollowsEnabledState] = useState(true);
    const [bookingsEnabled, setBookingsEnabledState] = useState(true);

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const saved = await AsyncStorage.getItem(SETTINGS_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (parsed.isPrivate !== undefined) setIsPrivateState(parsed.isPrivate);
                    if (parsed.likesEnabled !== undefined) setLikesEnabledState(parsed.likesEnabled);
                    if (parsed.followsEnabled !== undefined) setFollowsEnabledState(parsed.followsEnabled);
                    if (parsed.bookingsEnabled !== undefined) setBookingsEnabledState(parsed.bookingsEnabled);
                }
            } catch (e) {
                console.error('Failed to load settings from storage:', e);
            }
        };

        loadSettings();
    }, []);

    const saveSettings = async (updates: Partial<{
        isPrivate: boolean;
        likesEnabled: boolean;
        followsEnabled: boolean;
        bookingsEnabled: boolean;
    }>) => {
        try {
            const current = {
                isPrivate,
                likesEnabled,
                followsEnabled,
                bookingsEnabled,
                ...updates
            };
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(current));
        } catch (e) {
            console.error('Failed to save settings:', e);
        }
    };

    const setIsPrivate = (val: boolean) => {
        setIsPrivateState(val);
        saveSettings({ isPrivate: val });
    };

    const setLikesEnabled = (val: boolean) => {
        setLikesEnabledState(val);
        saveSettings({ likesEnabled: val });
    };

    const setFollowsEnabled = (val: boolean) => {
        setFollowsEnabledState(val);
        saveSettings({ followsEnabled: val });
    };

    const setBookingsEnabled = (val: boolean) => {
        setBookingsEnabledState(val);
        saveSettings({ bookingsEnabled: val });
    };

    return {
        isPrivate,
        setIsPrivate,
        likesEnabled,
        setLikesEnabled,
        followsEnabled,
        setFollowsEnabled,
        bookingsEnabled,
        setBookingsEnabled,
    };
}
