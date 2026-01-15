import React, { useEffect } from 'react';
import { StyleSheet, FlatList, View, Platform, useWindowDimensions } from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { FeedHeader } from '@/components/headers/feed-header';
import { StoriesRow } from '@/components/feed/stories-row';
import { PostCard } from '@/components/feed/post-card';
import { Post, Story } from '@/types';
import { useNavigation } from '@/components/navigation/navigation-context';

// Sample Data
const STORIES: Story[] = [
  { id: '1', userId: 'u1', user: { name: 'Coach Sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200' }, imageUrl: '' },
  { id: '2', userId: 'u2', user: { name: 'Mike P.', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200' }, imageUrl: '' },
  { id: '3', userId: 'u3', user: { name: 'Flex Gym', avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200' }, imageUrl: '' },
  { id: '4', userId: 'u4', user: { name: 'Jessica R.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200' }, imageUrl: '' },
];

const POSTS: Post[] = [
  {
    id: 'p1',
    userId: 'u2',
    user: {
      name: 'Mike P.',
      avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200',
      location: 'Venice Beach Gym'
    },
    timeAgo: '2h ago',
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
    achievement: 'NEW DEADLIFT PR!',
    stats: [
      { label: 'lbs', value: '315', type: 'weight' },
      { label: 'Strength', value: '', type: 'strength' }
    ],
    content: 'Finally hit the three plate milestone! Form felt solid. Huge thanks to @CoachSarah for the programming. #LegDay #Gains',
    likesCount: 124,
    commentsCount: 18
  },
  {
    id: 'p2',
    userId: 'u1',
    user: {
      name: 'Coach Sarah',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
      isVerified: true,
      location: 'Elite Training'
    },
    timeAgo: '5h ago',
    imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800',
    stats: [
      { label: 'Plyometrics', value: '', type: 'plyometrics' }
    ],
    content: 'Explosive Power Sunday 🚀 Focusing on triple extension today. Box jumps and power cleans.',
    likesCount: 256,
    commentsCount: 42
  }
];

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const isLargeScreen = width >= 1024;
  const { setHideHeader } = useNavigation();

  // Ensure header is visible on Home screen
  useEffect(() => {
    setHideHeader(false);
  }, [setHideHeader]);

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={POSTS}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<StoriesRow stories={STORIES} />}
        renderItem={({ item }) => <PostCard post={item} />}
        contentContainerStyle={[
          styles.listContent,
          isLargeScreen && { paddingHorizontal: '5%' }
        ]}
        showsVerticalScrollIndicator={false}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,

  },
  listContent: {
    paddingBottom: 100, // Space for tab bar
  },
});
