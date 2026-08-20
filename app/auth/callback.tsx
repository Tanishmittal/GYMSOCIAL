import { supabase } from '@/services/client';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

function parseTokensFromUrl(url: string) {
    const hashIndex = url.indexOf('#');
    const queryIndex = url.indexOf('?');
    const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
    const query = queryIndex >= 0 ? url.slice(queryIndex + 1) : '';
    const params = new URLSearchParams([fragment, query].filter(Boolean).join('&'));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const error = params.get('error');
    const errorDescription = params.get('error_description');
    return { accessToken, refreshToken, error, errorDescription };
}

export default function AuthCallbackScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ access_token?: string; refresh_token?: string; error?: string; error_description?: string }>();
    const [status, setStatus] = useState('Completing sign in...');

    useEffect(() => {
        let cancelled = false;

        const completeAuth = async () => {
            try {
                let accessToken = params.access_token;
                let refreshToken = params.refresh_token;
                let oauthError = params.error;
                let oauthErrorDescription = params.error_description;

                if (!accessToken || !refreshToken) {
                    const url = await Linking.getInitialURL();
                    if (url) {
                        const parsed = parseTokensFromUrl(url);
                        accessToken = (accessToken || parsed.accessToken) ?? undefined;
                        refreshToken = (refreshToken || parsed.refreshToken) ?? undefined;
                        oauthError = (oauthError || parsed.error) ?? undefined;
                        oauthErrorDescription = (oauthErrorDescription || parsed.errorDescription) ?? undefined;
                    }
                }

                if (oauthError) {
                    if (!cancelled) {
                        setStatus(oauthErrorDescription || 'Sign in failed. Please try again.');
                    }
                    setTimeout(() => {
                        if (!cancelled) router.replace('/(auth)/login');
                    }, 1500);
                    return;
                }

                if (!accessToken || !refreshToken) {
                    if (!cancelled) setStatus('No session found. Redirecting...');
                    setTimeout(() => {
                        if (!cancelled) router.replace('/(auth)/login');
                    }, 1500);
                    return;
                }

                await supabase.auth.setSession({
                    access_token: accessToken,
                    refresh_token: refreshToken,
                });

                if (!cancelled) {
                    router.replace('/(tabs)');
                }
            } catch (err) {
                if (!cancelled) setStatus('Something went wrong. Please try again.');
                setTimeout(() => {
                    if (!cancelled) router.replace('/(auth)/login');
                }, 1500);
            }
        };

        completeAuth();

        return () => {
            cancelled = true;
        };
    }, []);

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