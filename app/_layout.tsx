import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, StyleSheet, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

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

function formatDeletionDate(iso: string | null) {
  if (!iso) return '30 days from deactivation';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '30 days from deactivation';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function PendingDeletionScreen({
  scheduledDeletionAt,
  onReactivated,
}: {
  scheduledDeletionAt: string | null;
  onReactivated: () => void;
}) {
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const secondaryText = useThemeColor({}, 'secondary');
  const [reactivating, setReactivating] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [renderedAt] = useState(() => Date.now());

  const isExpired = scheduledDeletionAt
    ? new Date(scheduledDeletionAt).getTime() <= renderedAt
    : false;

  const handleReactivate = async () => {
    setReactivating(true);
    setErrorMsg('');
    try {
      const { error } = await AuthService.reactivateAccount();
      if (error) {
        setErrorMsg(
          error instanceof Error
            ? error.message
            : 'Could not reactivate your account. Please try again.'
        );
        return;
      }
      onReactivated();
    } catch {
      setErrorMsg('Could not reactivate your account. Please try again.');
    } finally {
      setReactivating(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const { error } = await signOut();
      if (error) throw error;
    } catch {
      Alert.alert('Could not log out', 'Check your connection and try again.');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor,
        paddingTop: insets.top + 24,
        paddingBottom: insets.bottom + 24,
        paddingHorizontal: 24,
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          backgroundColor: cardColor,
          borderColor,
          borderWidth: 1,
          borderRadius: 20,
          padding: 24,
          gap: 16,
        }}
      >
        <ThemedText type="title" style={{ fontSize: 22, fontWeight: '800', textAlign: 'center' }}>
          {isExpired ? 'Account Scheduled for Removal' : 'Account Deactivated'}
        </ThemedText>
        <ThemedText style={{ color: secondaryText, textAlign: 'center', lineHeight: 22 }}>
          {isExpired
            ? 'Your 1-month reactivation window has ended. This account is pending permanent removal.'
            : `Your account is scheduled for permanent deletion on ${formatDeletionDate(scheduledDeletionAt)}. Your profile and posts are hidden until then.`}
        </ThemedText>

        {!isExpired ? (
          <ThemedText style={{ color: secondaryText, textAlign: 'center', fontSize: 13 }}>
            Want to keep using GymSocial? Reactivate now to restore full access.
          </ThemedText>
        ) : null}

        {errorMsg ? (
          <ThemedText style={{ color: '#F04438', textAlign: 'center', fontSize: 13 }}>
            {errorMsg}
          </ThemedText>
        ) : null}

        {!isExpired ? (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={reactivating || signingOut}
            onPress={() => { void handleReactivate(); }}
            style={{
              minHeight: 48,
              borderRadius: 12,
              backgroundColor: '#111111',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 4,
              opacity: reactivating ? 0.7 : 1,
            }}
          >
            {reactivating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <ThemedText style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>
                Reactivate Account
              </ThemedText>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => { void Linking.openURL('mailto:support@gymsocial.in?subject=Account%20Reactivation'); }}
            style={{
              minHeight: 48,
              borderRadius: 12,
              borderWidth: 1,
              borderColor,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 4,
            }}
          >
            <ThemedText style={{ fontWeight: '700', fontSize: 15 }}>Contact Support</ThemedText>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          accessibilityRole="button"
          disabled={reactivating || signingOut}
          onPress={() => { void handleSignOut(); }}
          style={{
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ThemedText style={{ color: '#F04438', fontWeight: '700', fontSize: 15 }}>
            {signingOut ? 'Logging out…' : 'Log Out'}
          </ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [profile, setProfile] = useState<{
    user: NonNullable<typeof user>;
    attempt: number;
    complete: boolean | null;
    deletedAt: string | null;
    scheduledDeletionAt: string | null;
  }>();
  const current = profile && profile.user === user && profile.attempt === attempt ? profile : undefined;
  const isProfileComplete = current?.complete;
  const isDeleted = Boolean(current?.deletedAt);
  const isProfileChecking = !!user && !current;
  const profileFailed = isProfileComplete === null;

  useEffect(() => {
    if (loading || !user) return;
    let cancelled = false;
    void AuthService.getAccountStatus(user.id).then(status => {
      if (!cancelled) {
        setProfile({
          user,
          attempt,
          complete: status.isComplete,
          deletedAt: status.deletedAt,
          scheduledDeletionAt: status.scheduledDeletionAt,
        });
      }
    }).catch(() => {
      if (cancelled) return;
      // Keep the current screen during a failed background session refresh.
      setProfile(previous => ({
        user,
        attempt,
        complete: previous?.user.id === user.id && previous.complete ? true : null,
        deletedAt: previous?.user.id === user.id ? previous.deletedAt : null,
        scheduledDeletionAt: previous?.user.id === user.id ? previous.scheduledDeletionAt : null,
      }));
    });
    return () => { cancelled = true; };
  }, [user, loading, attempt]);

  useEffect(() => {
    if (loading || isProfileChecking || profileFailed || isDeleted) return;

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
  }, [user, loading, segments, isProfileComplete, isProfileChecking, profileFailed, isDeleted, router]);

  if (profileFailed && segments[0] !== 'auth') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 }}>
        <ThemedText>Could not load your profile.</ThemedText>
        <TouchableOpacity accessibilityRole="button" onPress={() => setAttempt(value => value + 1)}>
          <ThemedText style={{ color: '#2E90FA', padding: 12 }}>Try again</ThemedText>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading || (isProfileChecking && (profile?.user.id !== user?.id || profile?.complete === null))) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2E90FA" />
      </View>
    );
  }

  if (user && isDeleted && segments[0] !== 'auth') {
    return (
      <PendingDeletionScreen
        scheduledDeletionAt={current?.scheduledDeletionAt ?? null}
        onReactivated={() => setAttempt(value => value + 1)}
      />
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

