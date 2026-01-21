import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { FloatingChat } from '@/components/navigation/floating-chat';
import { NavigationProvider } from '@/components/navigation/navigation-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [isProfileChecking, setIsProfileChecking] = useState(true);
  const [isProfileComplete, setIsProfileComplete] = useState<boolean | null>(null);

  useEffect(() => {
    if (loading) return;

    const checkProfile = async () => {
      if (user) {
        const complete = await AuthService.isProfileComplete(user.id);
        setIsProfileComplete(complete);
      } else {
        setIsProfileComplete(null);
      }
      setIsProfileChecking(false);
    };

    checkProfile();
  }, [user, loading]);

  useEffect(() => {
    if (loading || isProfileChecking) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user) {
      // Not logged in -> force login
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
    } else if (isProfileComplete === false) {
      // Logged in but profile incomplete -> force onboarding
      if (segments[1] !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      }
    } else if (inAuthGroup) {
      // Logged in and profile complete -> redirect to home if in auth screens
      router.replace('/(tabs)');
    }
  }, [user, loading, segments, isProfileComplete, isProfileChecking]);

  if (loading || isProfileChecking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2E90FA" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <AuthGuard>
        <NavigationProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <View style={{ flex: 1 }}>
              <Stack
                screenOptions={{
                  headerShown: false,
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="gym/[id]" options={{ headerShown: false, presentation: 'card' }} />
                <Stack.Screen name="create-gym" options={{ presentation: 'modal', headerShown: false }} />
                <Stack.Screen name="book-gym" options={{ presentation: 'modal', headerShown: false }} />
                <Stack.Screen name="log-workout" options={{ presentation: 'modal', headerShown: false }} />
                <Stack.Screen name="log-nutrition" options={{ presentation: 'modal', headerShown: false }} />
                <Stack.Screen name="edit-profile" options={{ presentation: 'modal', headerShown: false }} />
                <Stack.Screen name="settings" options={{ title: 'Settings', headerShown: false }} />
                <Stack.Screen name="notifications" options={{ title: 'Notifications', headerShown: false }} />
                <Stack.Screen name="messages/index" options={{ presentation: 'modal', title: 'Messages', headerShown: false }} />
                <Stack.Screen name="messages/[id]" options={{ title: 'Chat', headerShown: false }} />
              </Stack>

              <FloatingChat />
            </View>
            <StatusBar style="auto" />
          </ThemeProvider>
        </NavigationProvider>
      </AuthGuard>
    </AuthProvider>
  );
}

