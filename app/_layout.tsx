import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { GlobalErrorBoundaryComponent } from '@/components/ErrorBoundary';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { NavigationProvider } from '@/ui-state/navigation-context';
import { FloatingChat } from '@/widgets/chat/floating-chat';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export const unstable_settings = {
  anchor: '(tabs)',
};

function AuthenticatedChat() {
  const { user } = useAuth();
  if (!user) return null;
  return <FloatingChat />;
}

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
    // Root '/' has 0 segments. 'auth' callback and the exact gym profile view
    // (/gym/:id) are public. Sub-routes like /gym/:id/edit and /gym/:id/review
    // require login.
    const isPublicRoute =
      (segments as any).length === 0 ||
      segments[0] === 'auth' ||
      (segments[0] === 'gym' && (segments as any).length === 2);

    if (!user) {
      // Not logged in
      if (!inAuthGroup && !isPublicRoute) {
        // If not in auth group AND not on a public route, redirect to login
        // But since we have a landing page at root, we actually want to redirect to root maybe?
        // Or specific protected routes should be guarded? 
        // For now, let's say anything NOT (auth) and NOT public needs login.
        // Actually, if they try to access /profile and not logged in -> redirect login.
        // If they access / (root) -> allow.

        // Let's simplified: If we are deep linking to a protected route, save it? 
        // For now, simple guard:
        router.replace('/(auth)/login');
      }
    } else if (isProfileComplete === false && !isPublicRoute) {
      // Logged in but profile incomplete -> force onboarding
      if (segments[1] !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      }
    } else if (inAuthGroup) {
      // Logged in and profile complete -> redirect to tabs (feed)
      router.replace('/(tabs)');
    }
    // If user is logged in and on root '/', we might want to redirect to tabs?
    else if (user && (segments as any).length === 0) {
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
    <SafeAreaProvider>
      <AuthProvider>
        <AuthGuard>
          <NavigationProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <GlobalErrorBoundaryComponent>
                <View style={{ flex: 1 }}>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                    }}
                  >
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                    <Stack.Screen
                      name="(auth)"
                      options={{
                        headerShown: false,
                        presentation: 'card', // Standard page navigation
                        animation: 'slide_from_right',
                      }}
                    />
                    <Stack.Screen name="gym/[id]" options={{ headerShown: false, presentation: 'card' }} />
                    <Stack.Screen name="create-gym" options={{ presentation: 'modal', headerShown: false }} />
                    <Stack.Screen name="book-gym" options={{ presentation: 'modal', headerShown: false }} />
                    <Stack.Screen name="log-workout" options={{ presentation: 'modal', headerShown: false }} />
                    <Stack.Screen name="log-nutrition" options={{ presentation: 'modal', headerShown: false }} />
                    <Stack.Screen name="edit-profile" options={{ presentation: 'modal', headerShown: false }} />
                    <Stack.Screen name="hub" options={{ presentation: 'transparentModal', animation: 'fade', headerShown: false }} />
                    <Stack.Screen name="settings" options={{ title: 'Settings', headerShown: false }} />
                    <Stack.Screen name="notifications" options={{ title: 'Notifications', headerShown: false }} />
                    <Stack.Screen name="messages/index" options={{ presentation: 'modal', title: 'Messages', headerShown: false }} />
                    <Stack.Screen name="messages/[id]" options={{ title: 'Chat', headerShown: false }} />
                  </Stack>

                  <AuthenticatedChat />
                </View>
              </GlobalErrorBoundaryComponent>
              <StatusBar style="auto" />
            </ThemeProvider>
          </NavigationProvider>
        </AuthGuard>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

