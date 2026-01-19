import React, { useState } from 'react';
import { StyleSheet, View, Pressable, ScrollView } from 'react-native';
import { ThemedText } from '@/components/ui/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { WorkoutHeatmap } from './workout-heatmap';
import { ProgressPhotos } from './progress-photos';
import { ActiveChallenges } from './active-challenges';
import { WeeklySplit } from './weekly-split';
import { UserPostGrid } from './user-post-grid';

const TABS = [
    { id: 'overview', label: 'Overview', icon: 'chart.bar.fill' },
    { id: 'posts', label: 'Posts', icon: 'square.grid.3x3.fill' },
];

export function ProfileTabs() {
    const [activeTab, setActiveTab] = useState('overview');
    const textColor = useThemeColor({}, 'text');
    const secondaryColor = useThemeColor({}, 'secondary');
    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');

    return (
        <View style={styles.container}>
            {/* Tab Bar */}
            <View style={[styles.tabBar, { borderBottomColor: border }]}>
                {TABS.map((tab) => (
                    <Pressable
                        key={tab.id}
                        style={[
                            styles.tabItem,
                            activeTab === tab.id && { borderBottomColor: accentColor, borderBottomWidth: 2 }
                        ]}
                        onPress={() => setActiveTab(tab.id)}
                    >
                        <IconSymbol
                            name={tab.icon as any}
                            size={20}
                            color={activeTab === tab.id ? accentColor : secondaryColor}
                        />
                        <ThemedText style={[
                            styles.tabLabel,
                            { color: activeTab === tab.id ? textColor : secondaryColor }
                        ]}>
                            {tab.label}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>

            {/* Tab Content */}
            {activeTab === 'overview' && (
                <ScrollView showsVerticalScrollIndicator={false}>
                    <WorkoutHeatmap />
                    <WeeklySplit />
                    <ProgressPhotos />
                    <ActiveChallenges />
                </ScrollView>
            )}

            {activeTab === 'posts' && <UserPostGrid />}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        borderBottomWidth: 1,
    },
    tabItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        gap: 6,
    },
    tabLabel: {
        fontSize: 12,
        fontWeight: '700',
    },
});
