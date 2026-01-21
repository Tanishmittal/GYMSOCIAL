import { Story } from '@/types';
import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { StoryCircle } from './story-circle';
import { StoryViewer } from './story-viewer';

interface StoriesRowProps {
    stories: Story[];
}

export function StoriesRow({ stories }: StoriesRowProps) {
    const [viewerVisible, setViewerVisible] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const handleStoryPress = (index: number) => {
        setSelectedIndex(index);
        setViewerVisible(true);
    };

    return (
        <>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.container}
            >
                <StoryCircle isAddButton onPress={() => console.log('Add Story')} />
                {stories.map((story, index) => (
                    <StoryCircle
                        key={story.id}
                        user={story.user}
                        onPress={() => handleStoryPress(index)}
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
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
});
