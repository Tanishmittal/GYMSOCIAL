import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { UserFollowCard } from '@/pages/discover/_widgets/user-follow-card';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useUserRelationsPage } from './useUserRelationsPage';

export function UserRelationsPage() {
    const router = useRouter();
    const { username, activeTab, setActiveTab, relations, followedGyms, loading } = useUserRelationsPage();

    const accentColor = useThemeColor({}, 'accent');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');
    const secondaryColor = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title={username} leftAction="back" />

            {/* Tab Bar */}
            <View style={[styles.tabBar, { borderBottomColor: borderColor }]}>
                {['followers', 'following'].map((tab) => (
                    <Pressable
                        key={tab}
                        style={[
                            styles.tabItem,
                            activeTab === tab && { borderBottomColor: accentColor, borderBottomWidth: 2 }
                        ]}
                        onPress={() => setActiveTab(tab)}
                    >
                        <ThemedText style={[
                            styles.tabLabel,
                            { color: activeTab === tab ? accentColor : secondaryColor }
                        ]}>
                            {tab}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>

            <FlatList
                data={relations}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={
                    activeTab === 'following' && followedGyms.length > 0 ? (
                        <View style={styles.gymsSection}>
                            <ThemedText style={[styles.sectionTitle, { color: secondaryColor }]}>
                                Gyms ({followedGyms.length})
                            </ThemedText>
                            {followedGyms.map((gym) => (
                                <Pressable
                                    key={gym.id}
                                    accessibilityRole="button"
                                    onPress={() => router.push({ pathname: '/gym/[id]', params: { id: gym.id } })}
                                    style={({ pressed }) => [
                                        styles.gymRow,
                                        { backgroundColor: cardBg, borderColor, opacity: pressed ? 0.75 : 1 },
                                    ]}
                                >
                                    <Avatar uri={gym.image_url || undefined} name={gym.name} size={42} />
                                    <View style={styles.gymMeta}>
                                        <View style={styles.gymNameRow}>
                                            <ThemedText style={styles.gymName} numberOfLines={1}>
                                                {gym.name}
                                            </ThemedText>
                                            {gym.is_verified && (
                                                <IconSymbol name="checkmark.seal.fill" size={14} color="#0A84FF" />
                                            )}
                                        </View>
                                        {!!gym.location && (
                                            <ThemedText style={[styles.gymLocation, { color: secondaryColor }]} numberOfLines={1}>
                                                {gym.location}
                                            </ThemedText>
                                        )}
                                    </View>
                                    <IconSymbol name="chevron.right" size={14} color={secondaryColor} />
                                </Pressable>
                            ))}
                            {relations.length > 0 && (
                                <ThemedText style={[styles.sectionTitle, { color: secondaryColor, marginTop: 8 }]}>
                                    People ({relations.length})
                                </ThemedText>
                            )}
                        </View>
                    ) : undefined
                }
                renderItem={({ item }) => (
                    <View style={styles.cardWrapper}>
                        <UserFollowCard user={item} fullWidth />
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    !loading && !(activeTab === 'following' && followedGyms.length > 0) ? (
                        <View style={{ padding: 30, alignItems: 'center' }}>
                            <ThemedText style={{ color: secondaryColor }}>
                                No {activeTab} found.
                            </ThemedText>
                        </View>
                    ) : undefined
                }
            />
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    tabBar: {
        flexDirection: 'row',
        borderBottomWidth: 1,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
    },
    tabLabel: {
        fontSize: 14,
        fontWeight: '600',
        textTransform: 'capitalize',
    },
    listContent: {
        padding: 16,
    },
    cardWrapper: {
        marginBottom: 12,
    },
    gymsSection: {
        gap: 10,
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    gymRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        minHeight: 64,
    },
    gymMeta: {
        flex: 1,
        gap: 2,
    },
    gymNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    gymName: {
        fontSize: 15,
        fontWeight: '700',
        flexShrink: 1,
    },
    gymLocation: {
        fontSize: 12,
    },
});
