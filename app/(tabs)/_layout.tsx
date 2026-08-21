import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';

import { Colors } from '@/constants/theme';
import { IconSymbolName } from '@/elements/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { TabBar } from '@/layouts/TabBar.native';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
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
          tabBarIcon: 'house.fill' as IconSymbolName as any,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: 'search' as IconSymbolName as any,
        }}
      />
      <Tabs.Screen
        name="arena"
        options={{
          title: 'Arena',
          tabBarIcon: 'trophy.fill' as IconSymbolName as any,
        }}
      />
      <Tabs.Screen
        name="my-fitness"
        options={{
          title: 'MyFitness',
          tabBarIcon: 'dumbbell.fill' as IconSymbolName as any,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: 'person.fill' as IconSymbolName as any,
        }}
      />
      <Tabs.Screen
        name="post"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
