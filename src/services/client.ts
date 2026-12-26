import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, AppStateStatus, Platform } from 'react-native';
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
    storage = AsyncStorage;
}

// A lost Android connection can leave native requests queued long after the
// screen stops waiting. Release the socket and auth lock for subsequent reads.
const fetchWithReadDeadline: typeof fetch = async (input, init) => {
    const method = init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET');
    const url = typeof input === 'object' && 'url' in input ? input.url : String(input);
    if (!['GET', 'HEAD'].includes(method.toUpperCase()) || !/\/(auth|rest)\/v1\//.test(url)) {
        return fetch(input, init);
    }
    const controller = new AbortController();
    const original = init?.signal ?? (typeof input === 'object' && 'signal' in input ? input.signal : undefined);
    const cancel = () => controller.abort();
    if (original?.aborted) cancel();
    else original?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, 11000);
    try {
        return await fetch(input, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
        original?.removeEventListener('abort', cancel);
    }
};

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder',
    {
    global: { fetch: fetchWithReadDeadline },
    auth: {
        storage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
    },
});

// Refresh auth session when app comes to foreground (native only)
if (Platform.OS !== 'web') {
    AppState.addEventListener('change', (state: AppStateStatus) => {
        if (state === 'active') {
            supabase.auth.startAutoRefresh();
        } else {
            supabase.auth.stopAutoRefresh();
        }
    });
}
