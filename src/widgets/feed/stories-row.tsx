import { ProfileService } from '@/services/profile.service';
import { useAuth } from '@/services/auth-context';
import { Story } from '@/types';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { StoryCircle } from './story-circle';
import { StoryViewer } from './story-viewer';

interface StoriesRowProps {
    stories: Story[];
}

export function StoriesRow({ stories }: StoriesRowProps) {
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | undefined>(undefined);
    const [currentUserName, setCurrentUserName] = useState<string | undefined>(undefined);

    const router = useRouter();
    const { user } = useAuth();

    useEffect(() => {
        if (!user) return;
        const metaAvatar = user.user_metadata?.avatar_url || user.user_metadata?.avatar;
        const metaName = user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.username;
        if (metaAvatar) setCurrentUserAvatar(metaAvatar);
        if (metaName) setCurrentUserName(metaName);

        ProfileService.getProfile(user.id).then(({ data }) => {
            if (data?.avatar) setCurrentUserAvatar(data.avatar);
            if (data?.name) setCurrentUserName(data.name);
        }).catch(() => {});
    }, [user]);

    // Check if the current user has any active story
    const myStoryIndex = stories.findIndex((s) => s.userId === user?.id);
    const hasMyStory = myStoryIndex !== -1;

    // Filter out current user's story from the subsequent list if it's already shown in "Your Story"
    const otherStories = user ? stories.filter((s) => s.userId !== user.id) : stories;

    const handleMyStoryPress = () => {
        if (hasMyStory) {
            setSelectedIndex(myStoryIndex);
            setViewerVisible(true);
        } else {
            router.push('/post/story');
        }
    };

    const handleOtherStoryPress = (story: Story) => {
        const fullIndex = stories.findIndex((s) => s.id === story.id);
        setSelectedIndex(fullIndex !== -1 ? fullIndex : 0);
        setViewerVisible(true);
    };

    return (
        <>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.container}
            >
                <StoryCircle
                    isAddButton
                    hasActiveStory={hasMyStory}
                    user={{
                        name: currentUserName || 'You',
                        avatar: currentUserAvatar || '',
                    }}
                    onPress={handleMyStoryPress}
                    onAddPress={() => router.push('/post/story')}
                />
                {otherStories.map((story) => (
                    <StoryCircle
                        key={story.id}
                        story={story}
                        user={story.user}
                        onPress={() => handleOtherStoryPress(story)}
                    />
                ))}
            </ScrollView>

            <StoryViewer
                isVisible={viewerVisible}
                stories={stories}
                initialIndex={selectedIndex}
                onClose={() => setViewerVisible(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        alignItems: 'center',
    },
});
