import { LABELS } from '@/constants/labels';
import { EmptyState } from '@/elements/empty-state';
import { ThemedText } from '@/elements/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AppShell } from '@/layouts/AppShell';
import { PostCard } from '@/widgets/feed/post-card';
import { StoriesRow } from '@/widgets/feed/stories-row';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useHomePage } from './useHomePage';

export function HomePage() {
    const isDark = useColorScheme() === 'dark';
    const router = useRouter();

    const {
        posts,
        stories,
        loading,
        refreshing,
        error,
        isLargeScreen,
        handleRefresh,
        handleCommentPosted,
        handlePostDeleted,
        loadFeed
    } = useHomePage();

    const header = useMemo(
        () => (
            <View style={styles.header}>
                <StoriesRow stories={stories} />
            </View>
        ),
        [stories]
    );

    const backgroundLayer = (
        <View
            style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: isDark ? '#000000' : '#FFFFFF' },
            ]}
        />
    );

    if (loading) {
        return (
            <AppShell headerType="feed" background={backgroundLayer}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <ThemedText style={styles.loadingText}>{LABELS.HOME.LOADING_FEED}</ThemedText>
                </View>
            </AppShell>
        );
    }

    return (
        <AppShell headerType="feed" background={backgroundLayer}>
            <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={header}
                renderItem={({ item }) => (
                    <PostCard
                        post={item}
                        onCommentPosted={handleCommentPosted}
                        onPostDeleted={handlePostDeleted}
                    />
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
                            title={LABELS.HOME.FAILED_LOAD_FEED}
                            description={error}
                            actionLabel={LABELS.COMMON.TRY_AGAIN}
                            onActionPress={() => loadFeed(true)}
                        />
                    ) : (
                        <EmptyState
                            title={LABELS.HOME.NO_UPDATES}
                            description={LABELS.HOME.NO_UPDATES_DESC}
                            actionLabel={LABELS.HOME.FIND_PEOPLE}
                            onActionPress={() => router.push('/(tabs)/discover')}
                        />
                    )
                }
            />
        </AppShell>
    );
}

const styles = StyleSheet.create({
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
        paddingTop: 6,
        paddingBottom: 110, // Space for tab bar
    },
    header: {
        marginBottom: 8,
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
