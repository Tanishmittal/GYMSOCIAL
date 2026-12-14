import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GlobalErrorBoundaryComponent } from '@/components/ErrorBoundary';
import { UpdateBanner } from '@/components/UpdateBanner';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { AuthProvider, useAuth } from '@/services/auth-context';
import { AuthService } from '@/services/auth.service';
import { NavigationProvider, useNavigation } from '@/ui-state/navigation-context';
import { FloatingChat } from '@/widgets/chat/floating-chat';
import { CreatorHubSidebar } from '@/widgets/hub/CreatorHubSidebar';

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
    const isPublicRoute =
      (segments as any).length === 0 ||
      segments[0] === 'auth' ||
      (segments[0] === 'gym' && (segments as any).length === 2);

    if (!user) {
      if (!inAuthGroup && !isPublicRoute) {
        router.replace('/(auth)/login');
      }
    } else if (isProfileComplete === false && !isPublicRoute) {
      if (segments[1] !== 'onboarding') {
        router.replace('/(auth)/onboarding');
      }
    } else if (inAuthGroup) {
      router.replace('/(tabs)');
    } else if (user && (segments as any).length === 0) {
      router.replace('/(tabs)');
    }
  }, [user, loading, segments, isProfileComplete, isProfileChecking, router]);

  if (loading || isProfileChecking) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2E90FA" />
      </View>
    );
  }

  return <>{children}</>;
}

function AppLayoutContent() {
  const { isHubOpen, setHubOpen } = useNavigation();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const progress = useSharedValue(0);

  const backgroundColor = useThemeColor({}, 'background');
  const borderColor = useThemeColor({}, 'border');

  const pushDistance = isDesktop ? 380 : Math.min(width * 0.80, 320);

  useEffect(() => {
    progress.value = withTiming(isHubOpen ? 1 : 0, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [isHubOpen, progress]);

  const mainScreenAnimatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0, 1],
      [0, pushDistance]
    );
    const scale = interpolate(
      progress.value,
      [0, 1],
      [1, 0.95]
    );
    const rotateY = `${interpolate(progress.value, [0, 1], [0, -15])}deg`;
    const borderRadius = interpolate(progress.value, [0, 1], [0, 24]);
    const borderWidth = interpolate(progress.value, [0, 1], [0, 1]);

    return {
      flex: 1,
      transform: [
        { perspective: 750 },
        { translateX },
        { scale },
        { rotateY }
      ],
      borderRadius,
      borderWidth,
      borderColor,
      overflow: 'hidden',
    };
  });

  return (
    <View style={{ flex: 1, backgroundColor }}>
      <CreatorHubSidebar />

      <Animated.View
        style={[
          mainScreenAnimatedStyle,
          isHubOpen && {
          },
        ]}
      >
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
          <Stack.Screen name="create-post" options={{ presentation: 'modal', headerShown: false }} />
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

        {isHubOpen && (
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={0.92}
            onPress={() => setHubOpen(false)}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.08)', justifyContent: 'center', paddingLeft: 14 }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'rgba(255, 255, 255, 0.29)',
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 20,
                alignSelf: 'flex-start',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.35)',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 6,
              }}>
                <ThemedText style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>‹</ThemedText>
                <ThemedText style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.3 }}>Return</ThemedText>
              </View>
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>

      <AuthenticatedChat />
    </View>
  );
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
                <AppLayoutContent />
                <UpdateBanner />
              </GlobalErrorBoundaryComponent>
              <StatusBar style="dark" />
            </ThemeProvider>
          </NavigationProvider>
        </AuthGuard>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

