import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { FeedHeader } from '@/components/feed/feed-header';

export default function TrainScreen() {
    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Train</ThemedText>
            <ThemedText>Coming soon...</ThemedText>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
