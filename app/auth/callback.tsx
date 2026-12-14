import { supabase } from '@/services/client';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import React, { useEffect } from 'react';
import { Alert, ActivityIndicator, StyleSheet, View } from 'react-native';

function parseTokensFromUrl(url: string) {
    const hashIndex = url.indexOf('#');
    const queryIndex = url.indexOf('?');
    const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
    const query = queryIndex >= 0 ? url.slice(queryIndex + 1) : '';
    const params = new URLSearchParams([fragment, query].filter(Boolean).join('&'));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const error = params.get('error');
    return { accessToken, refreshToken, error };
}

export default function AuthCallbackScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ access_token?: string; refresh_token?: string; error?: string }>();

    useEffect(() => {
        let cancelled = false;

        const completeAuth = async () => {
            try {
                let accessToken = params.access_token;
                let refreshToken = params.refresh_token;
                let oauthError = params.error;

                if (!accessToken || !refreshToken) {
                    const url = await Linking.getInitialURL();
                    if (url) {
                        const parsed = parseTokensFromUrl(url);
                        accessToken = (accessToken || parsed.accessToken) ?? undefined;
                        refreshToken = (refreshToken || parsed.refreshToken) ?? undefined;
                        oauthError = (oauthError || parsed.error) ?? undefined;
                    }
                }

                if (oauthError || !accessToken || !refreshToken) throw new Error('Sign-in incomplete');
                const { error } = await supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                });

                if (error) throw error;
                if (!cancelled) {
                    router.replace('/(tabs)');
                }
            } catch {
                if (!cancelled) {
                    router.replace('/(auth)/login');
                    Alert.alert('Sign-in incomplete', 'Please try signing in again.');
                }
            }
        };

        completeAuth();

        return () => {
            cancelled = true;
        };
    }, [params.access_token, params.error, params.refresh_token, router]);

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#2E90FA" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});