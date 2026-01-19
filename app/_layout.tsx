import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import 'react-native-reanimated';

import { FloatingChat } from '@/components/navigation/floating-chat';
import { NavigationProvider } from '@/components/navigation/navigation-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <NavigationProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <View style={{ flex: 1 }}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="gym/[id]" options={{ headerShown: false, presentation: 'card' }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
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

          {/* Global UI Components */}
          <FloatingChat />
        </View>
        <StatusBar style="auto" />
      </ThemeProvider>
    </NavigationProvider>
  );
}
