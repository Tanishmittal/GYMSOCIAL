import { createClient } from '@supabase/supabase-js';
import { AppStateStatus, Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
        '[Supabase] Warning: EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY is not defined. ' +
        'Database requests will fail gracefully until credentials are provided.'
    );
}

// Use AsyncStorage for native, localStorage for web
interface SupportedStorage {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, value: string) => Promise<void>;
    removeItem: (key: string) => Promise<void>;
}

let storage: SupportedStorage;
if (Platform.OS === 'web') {
    // Web: use localStorage with in-memory fallback for SSR
    const memoryStore = new Map<string, string>();
    storage = {
        getItem: (key: string) => {
            if (typeof window !== 'undefined' && window.localStorage) {
                return Promise.resolve(window.localStorage.getItem(key));
            }
            return Promise.resolve(memoryStore.get(key) || null);
        },
        setItem: (key: string, value: string) => {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.setItem(key, value);
            } else {
                memoryStore.set(key, value);
            }
            return Promise.resolve();
        },
        removeItem: (key: string) => {
            if (typeof window !== 'undefined' && window.localStorage) {
                window.localStorage.removeItem(key);
            } else {
                memoryStore.delete(key);
            }
            return Promise.resolve();
        },
    };
} else {
    // Native: use AsyncStorage
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    storage = AsyncStorage;
}

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder',
    {
    auth: {
        storage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
});

// Refresh auth session when app comes to foreground (native only)
if (Platform.OS !== 'web') {
    const { AppState } = require('react-native');
    AppState.addEventListener('change', (state: AppStateStatus) => {
        if (state === 'active') {
            supabase.auth.startAutoRefresh();
        } else {
            supabase.auth.stopAutoRefresh();
        }
    });
}
