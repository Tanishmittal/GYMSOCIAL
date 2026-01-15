import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { TabBar } from '@/components/navigation/TabBar.native';
import { MainLayout } from '@/components/navigation/MainLayout';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <MainLayout>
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
          name="discover"
          options={{
            title: 'Discover',
            tabBarIcon: 'compass.fill' as any,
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
    </MainLayout>
  );
}
