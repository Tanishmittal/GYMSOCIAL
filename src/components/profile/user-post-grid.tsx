import { WeeklySplit } from '@/components/myfitness/weekly-split';
import { WorkoutHeatmap } from '@/components/myfitness/workout-heatmap';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActiveChallenges } from './active-challenges';
import { ProgressPhotos } from './progress-photos';

const POSTS = [
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400',
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=400',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400',
    'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=400',
    'https://images.unsplash.com/photo-1594381898411-846e7d193883?w=400',
    'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400',
    'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=400',
    'https://images.unsplash.com/photo-1518310383802-640c2de311b2?w=400',
];

export function UserPostGrid() {
    const [activeTab, setActiveTab] = useState('overview');
    const { width } = useWindowDimensions();
    const columnWidth = (width) / 3;
    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');

    const tabs = [
        { id: 'overview', icon: 'chart.bar.fill' },
        { id: 'posts', icon: 'square.grid.3x3.fill' },
        { id: 'reels', icon: 'play.circle.fill' },
        { id: 'saved', icon: 'bookmark.fill' },
    ];

    const renderGrid = () => (
        <View style={styles.grid}>
            {POSTS.map((uri, index) => (
                <Pressable
                    key={index}
                    style={[styles.gridItem, { width: columnWidth, height: columnWidth }]}
                >
                    <Image source={{ uri }} style={styles.image} />
                    {index === 0 && (
                        <View style={styles.multiIcon}>
                            <IconSymbol name="square.fill.on.square.fill" size={14} color="#fff" />
                        </View>
                    )}
                    {index === 4 && (
                        <View style={styles.multiIcon}>
                            <IconSymbol name="play.fill" size={14} color="#fff" />
                        </View>
                    )}
                </Pressable>
            ))}
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={[styles.tabBar, { borderTopColor: border }]}>
                {tabs.map((tab) => (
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
                    </Pressable>
                ))}
            </View>

            {activeTab === 'overview' && (
                <ScrollView showsVerticalScrollIndicator={false} style={styles.overviewScroll}>
                    <WorkoutHeatmap />
                    <WeeklySplit />
                    <ProgressPhotos />
                    <ActiveChallenges />
                </ScrollView>
            )}

            {(activeTab === 'posts' || activeTab === 'reels' || activeTab === 'saved') && renderGrid()}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        borderTopWidth: 1,
        marginBottom: 2,
    },
    tabItem: {
        flex: 1,
        height: 48,
        justifyContent: 'center',
        alignItems: 'center',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    gridItem: {
        padding: 1,
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    multiIcon: {
        position: 'absolute',
        top: 8,
        right: 8,
    },
    overviewScroll: {
        flex: 1,
    },
});
