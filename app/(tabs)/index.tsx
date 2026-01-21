import { PostCard } from '@/components/feed/post-card';
import { StoriesRow } from '@/components/feed/stories-row';
import { useNavigation } from '@/components/navigation/navigation-context';
import { EmptyState } from '@/components/ui/empty-state';
import { ThemedText } from '@/components/ui/themed-text';
import { ThemedView } from '@/components/ui/themed-view';
import { MOCK_STORIES } from '@/constants/mock-data';
import { SocialService } from '@/services/social.service';
import { Post } from '@/types';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, TouchableOpacity, View, useWindowDimensions } from 'react-native';

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 1024;
  const { setHideHeader } = useNavigation();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ensure header is visible on Home screen
  useEffect(() => {
    setHideHeader(false);
  }, [setHideHeader]);

  const loadFeed = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      setError(null);

      const result = await SocialService.getFeed(20, 0);

      if (result.error) {
        setError(result.error.message || 'Failed to load feed');
        if (!isRefresh) setPosts([]);
      } else {
        setPosts(result.data || []);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
      if (!isRefresh) setPosts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadFeed(true);
  };

  const handleCommentPosted = useCallback(() => {
    // Refresh feed after comment is posted
    loadFeed(true);
  }, [loadFeed]);

  const header = useMemo(
    () => (
      <View style={styles.header}>
        <View style={styles.headerTextBlock}>
          <ThemedText style={styles.headerTitle}>Today</ThemedText>
          <ThemedText style={styles.headerSubtitle}>Share progress or find a session</ThemedText>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Log a workout"
          style={styles.primaryCta}
          onPress={() => { }}
          hitSlop={8}
        >
          <ThemedText style={styles.primaryCtaText}>Log workout</ThemedText>
        </TouchableOpacity>
        <StoriesRow stories={MOCK_STORIES} />
      </View>
    ),
    []
  );

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <ThemedText style={styles.loadingText}>Loading feed...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <PostCard post={item} onCommentPosted={handleCommentPosted} />
        )}
        contentContainerStyle={[
          styles.listContent,
          isLargeScreen && { paddingHorizontal: '5%' }
        ]}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListEmptyComponent={
          error ? (
            <EmptyState
              title="Failed to load feed"
              description={error}
              actionLabel="Try again"
              onActionPress={() => loadFeed(true)}
            />
          ) : (
            <EmptyState
              title="No updates yet"
              description="Follow more people or share your first post to see activity here."
              actionLabel="Find people"
              onActionPress={() => { }}
            />
          )
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    opacity: 0.7,
  },
  listContent: {
    paddingBottom: 100, // Space for tab bar
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 12,
  },
  headerTextBlock: {
    gap: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
  },
  headerSubtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  primaryCta: {
    alignSelf: 'flex-start',
    backgroundColor: '#101828',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  primaryCtaText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});
