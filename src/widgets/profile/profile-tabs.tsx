import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { WeeklySplit } from '@/pages/my-fitness/_widgets/weekly-split';
import { WorkoutHeatmap } from '@/pages/my-fitness/_widgets/workout-heatmap';
import { PostGrid } from '@/widgets/shared/post-grid';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ActiveChallenges } from './active-challenges';
import { ProgressPhotos } from './progress-photos';

const TABS: { id: string; label: string; icon: IconSymbolName }[] = [
    { id: 'overview', label: 'Overview', icon: 'chart.bar.fill' },
    { id: 'posts', label: 'Posts', icon: 'square.grid.3x3.fill' },
];

export function ProfileTabs({ userId }: { userId?: string }) {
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
                            name={tab.icon}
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

            {activeTab === 'posts' && <PostGrid userId={userId} />}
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
