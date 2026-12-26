import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { SocialService } from '@/services/social.service';
import { PostCard } from '@/widgets/feed/post-card';
import { ScreenHeader } from '@/widgets/headers';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function PostDetailScreen() {
    const { id, commentId } = useLocalSearchParams<{ id: string; commentId?: string }>();
    const backgroundColor = useThemeColor({}, 'background');
    const { bottom } = useSafeAreaInsets();
    const primary = useThemeColor({}, 'primary');
    const secondary = useThemeColor({}, 'secondary');
    const badgeBg = useThemeColor({}, 'badgeBg');
    const [result, setResult] = useState<{ id: string; post: Awaited<ReturnType<typeof SocialService.getPost>>['data']; failed: boolean } | null>(null);
    const [attempt, setAttempt] = useState(0);
    const current = result?.id === id ? result : null;
    const reload = () => setAttempt(value => value + 1);

    useEffect(() => {
        if (!id) return;
        let active = true;
        SocialService.getPost(id).then(({ data, error }) => {
            if (active) {
                setResult({ id, post: data, failed: Boolean(error) });
                if (data?.id) {
                    SocialService.recordPostView(data.id);
                }
            }
        }).catch(() => {
            if (active) setResult({ id, post: null, failed: true });
        });
        return () => { active = false; };
    }, [id, attempt]);

    return (
        <View style={[styles.screen, { backgroundColor }]}>
            <ScreenHeader title="Post" leftAction="back" />
            {current?.post ? (
                <ScrollView contentContainerStyle={[styles.postContent, { paddingBottom: bottom + 24 }]}>
                    <PostCard
                        key={current.post.id}
                        post={current.post}
                        variant="detail"
                        initialCommentId={commentId}
                        onCommentPosted={reload}
                        onPostDeleted={() => setResult({ id, post: null, failed: false })}
                    />
                </ScrollView>
            ) : (
                <View style={styles.status}>
                    {id && !current ? (
                        <>
                            <ActivityIndicator color={primary} />
                            <ThemedText style={{ color: secondary }}>Loading post…</ThemedText>
                        </>
                    ) : (
                        <>
                            <View style={[styles.statusIcon, { backgroundColor: badgeBg }]}>
                                <IconSymbol name={current?.failed ? 'xmark.circle.fill' : 'photo.fill'} size={24} color={secondary} />
                            </View>
                            <ThemedText accessibilityRole="header" style={styles.statusTitle}>
                                {current?.failed ? 'Couldn’t load post' : 'Post unavailable'}
                            </ThemedText>
                            {!current?.failed && (
                                <ThemedText style={[styles.statusDescription, { color: secondary }]}>
                                    The post may have been deleted or is no longer visible to you.
                                </ThemedText>
                            )}
                        </>
                    )}
                    {current?.failed && (
                        <Pressable accessibilityRole="button" style={[styles.retry, { backgroundColor: badgeBg }]} onPress={() => {
                            setResult(null);
                            reload();
                        }}>
                            <ThemedText style={[styles.retryLabel, { color: primary }]}>Try again</ThemedText>
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
}
const styles = StyleSheet.create({
    screen: { flex: 1 },
    postContent: { paddingHorizontal: 12, paddingTop: 14 },
    status: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
    statusIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    statusTitle: { fontSize: 18, fontWeight: '700' },
    statusDescription: { textAlign: 'center', maxWidth: 300 },
    retry: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, justifyContent: 'center' },
    retryLabel: { fontWeight: '700' },
});
