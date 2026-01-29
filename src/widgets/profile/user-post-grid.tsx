import { IconSymbol, IconSymbolName } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { WeeklySplit } from '@/widgets/my-fitness/weekly-split';
import { WorkoutHeatmap } from '@/widgets/my-fitness/workout-heatmap';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActiveChallenges } from './active-challenges';
import { ProgressPhotos } from './progress-photos';

interface UserPostGridProps {
    userId?: string;
}

export function UserPostGrid({ userId }: UserPostGridProps) {
    const [posts, setPosts] = useState<{ id: string; imageUrl: string; content: string }[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!userId) return;

        const loadPosts = async () => {
            setLoading(true);
            const { data } = await SocialService.getUserPosts(userId);
            if (data) setPosts(data);
            setLoading(false);
        };

        loadPosts();
    }, [userId]);
    const [activeTab, setActiveTab] = useState('overview');
    const { width } = useWindowDimensions();
    const columnWidth = (width) / 3;
    const accentColor = useThemeColor({}, 'accent');
    const border = useThemeColor({}, 'border');
    const secondaryColor = useThemeColor({}, 'secondary');

    const tabs: { id: string; icon: IconSymbolName }[] = [
        { id: 'overview', icon: 'chart.bar.fill' },
        { id: 'posts', icon: 'square.grid.3x3.fill' },
        { id: 'reels', icon: 'play.circle.fill' },
        { id: 'saved', icon: 'bookmark.fill' },
    ];

    const renderGrid = () => (
        <View style={styles.grid}>
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={accentColor} />
                </View>
            ) : posts.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <ThemedText style={{ opacity: 0.6 }}>No posts yet</ThemedText>
                </View>
            ) : (
                posts.map((post, index) => (
                    <Pressable
                        key={post.id}
                        style={[styles.gridItem, { width: columnWidth, height: columnWidth }]}
                    >
                        <Image source={{ uri: post.imageUrl }} style={styles.image} />
                        {index === 0 && (
                            <View style={styles.multiIcon}>
                                <IconSymbol name="square.fill.on.square.fill" size={14} color="#fff" />
                            </View>
                        )}
                    </Pressable>
                ))
            )}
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
                            name={tab.icon}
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
    loadingContainer: {
        width: '100%',
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        width: '100%',
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
    }
});
