import { ProfileService } from '@/services/profile.service';
import { useAuth } from '@/services/auth-context';
import { Story } from '@/types';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { StoryCircle } from './story-circle';
import { StoryViewer } from './story-viewer';

interface StoriesRowProps {
    stories: Story[];
}

export function StoriesRow({ stories }: StoriesRowProps) {
    const [playback, setPlayback] = useState<{ stories: Story[]; index: number } | null>(null);
    const [seenStories, setSeenStories] = useState<Record<string, Set<string>>>({});
    const [currentUserAvatar, setCurrentUserAvatar] = useState<string | undefined>(undefined);
    const [currentUserName, setCurrentUserName] = useState<string | undefined>(undefined);

    const router = useRouter();
    const { user } = useAuth();
    const viewerKey = user?.id ?? 'guest';
    const markSeen = (id: string) => {
        setSeenStories(previous => previous[viewerKey]?.has(id) ? previous : {
            ...previous,
            [viewerKey]: new Set([...(previous[viewerKey] ?? []), id]),
        });
    };

    const syncCurrentUserProfile = useCallback(() => {
        if (!user) return;
        const metaAvatar = user.user_metadata?.avatar_url || user.user_metadata?.avatar;
        const metaName = user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.username;
        if (metaAvatar) setCurrentUserAvatar(metaAvatar);
        if (metaName) setCurrentUserName(metaName);

        ProfileService.getProfile(user.id).then(({ data }) => {
            if (data?.avatar !== undefined) setCurrentUserAvatar(data.avatar || undefined);
            if (data?.name) setCurrentUserName(data.name);
        }).catch(() => {});
    }, [user]);

    useEffect(() => {
        syncCurrentUserProfile();
    }, [syncCurrentUserProfile]);

    useFocusEffect(
        useCallback(() => {
            syncCurrentUserProfile();
        }, [syncCurrentUserProfile])
    );

    // The feed returns newest first. Keep authors in that order and play each group oldest first.
    const groups = new Map<string, Story[]>();
    for (const story of stories) {
        const key = story.userId || story.user.id || story.id;
        const group = groups.get(key);
        if (group) group.push(story);
        else groups.set(key, [story]);
    }
    const myStories = user ? groups.get(user.id) : undefined;
    const otherGroups = [...groups.entries()].filter(([key]) => key !== user?.id);

    const handleMyStoryPress = () => {
        if (myStories?.length) {
            setPlayback({ stories: [...myStories].reverse(), index: 0 });
        } else {
            router.push('/post/story');
        }
    };

    const handleOtherStoryPress = (groupIndex: number) => {
        setPlayback({
            stories: otherGroups.flatMap(([, group]) => [...group].reverse()),
            index: otherGroups.slice(0, groupIndex).reduce((total, [, group]) => total + group.length, 0),
        });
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
                    hasActiveStory={Boolean(myStories?.length)}
                    user={{
                        name: currentUserName || 'You',
                        avatar: currentUserAvatar || '',
                    }}
                    onPress={handleMyStoryPress}
                    onAddPress={() => router.push('/post/story')}
                />
                {otherGroups.map(([key, group], index) => (
                    <StoryCircle
                        key={key}
                        story={group[0]}
                        user={group[0].user}
                        isSeen={group.every(story => story.isSeen || seenStories[viewerKey]?.has(story.id))}
                        onPress={() => handleOtherStoryPress(index)}
                    />
                ))}
            </ScrollView>

            {playback && (
                <StoryViewer
                    isVisible
                    stories={playback.stories}
                    initialIndex={playback.index}
                    onSeen={markSeen}
                    onClose={() => setPlayback(null)}
                />
            )}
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
