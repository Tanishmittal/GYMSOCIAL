import { Tabs } from 'expo-router';
import React from 'react';
import { View, Platform, StyleSheet, Pressable, useWindowDimensions } from 'react-native';

import { TabBar } from '@/components/navigation/TabBar.native';
import { Sidebar } from '@/components/navigation/Sidebar.web';
import { RightSidebar } from '@/components/navigation/RightSidebar.web';
import { WebHeader } from '@/components/navigation/WebHeader.web';
import { FeedHeader } from '@/components/feed/feed-header';
import { NavigationProvider, useNavigation } from '@/components/navigation/navigation-context';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

function LayoutContent() {
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const { isSidebarVisible, toggleSidebar } = useNavigation();

  const isLargeScreen = width >= 1024;

  return (
    <View style={isLargeScreen ? styles.pageWrapper : { flex: 1 }}>
      {/* 1. Header Layer */}
      {Platform.OS === 'web' && isLargeScreen ? (
        <WebHeader />
      ) : (
        <FeedHeader />
      )}

      {/* 2. Body Layer */}
      <View style={styles.bodyContainer}>
        {/* Backdrop for overlay sidebar */}
        {Platform.OS === 'web' && isSidebarVisible && !isLargeScreen && (
          <Pressable
            style={styles.backdrop}
            onPress={toggleSidebar}
          />
        )}

        {Platform.OS === 'web' && <Sidebar />}

        <View style={styles.content}>
          <Tabs
            tabBar={(props) => Platform.OS === 'web' ? null : <TabBar {...props} />}
            screenOptions={{
              tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
              headerShown: false,
              tabBarStyle: Platform.OS === 'web' ? { display: 'none' } : undefined,
            }}>
            <Tabs.Screen
              name="index"
              options={{
                title: 'Feed',
                tabBarIcon: 'house.fill' as any,
              }}
            />
            <Tabs.Screen
              name="train"
              options={{
                title: 'Train',
                tabBarIcon: 'dumbbell.fill' as any,
              }}
            />
            <Tabs.Screen
              name="post"
              options={{
                title: 'Post',
                tabBarIcon: 'plus.circle.fill' as any,
              }}
            />
            <Tabs.Screen
              name="stats"
              options={{
                title: 'Stats',
                tabBarIcon: 'chart.bar.fill' as any,
              }}
            />
            <Tabs.Screen
              name="profile"
              options={{
                title: 'Profile',
                tabBarIcon: 'person.fill' as any,
              }}
            />
          </Tabs>
        </View>

        {Platform.OS === 'web' && <RightSidebar />}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <NavigationProvider>
      <LayoutContent />
    </NavigationProvider>
  );
}

const styles = StyleSheet.create({
  pageWrapper: {
    flex: 1,
    paddingHorizontal: '10%',
    backgroundColor: '#fff',
  },
  bodyContainer: {
    flex: 1,
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    maxWidth: 1600,
    alignSelf: 'center',
    width: '100%',
  },
  content: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 90,
  },
});
