import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { UserFollowCard } from '@/pages/discover/_widgets/user-follow-card';
import { ScreenHeader } from '@/widgets/headers';
import { useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { FollowedGymItem, RelationTab, useUserRelationsPage } from './useUserRelationsPage';

const RELATION_TABS: { key: RelationTab; label: string }[] = [
    { key: 'followers', label: 'Followers' },
    { key: 'following', label: 'Following (People)' },
    { key: 'following-gyms', label: 'Following (Gyms)' },
];

const EMPTY_MESSAGES: Record<RelationTab, string> = {
    followers: 'No followers found.',
    following: 'Not following any people yet.',
    'following-gyms': 'Not following any gyms yet.',
};

export function UserRelationsPage() {
    const router = useRouter();
    const { username, activeTab, setActiveTab, relations, followedGyms, counts, loading } = useUserRelationsPage();

    const accentColor = useThemeColor({}, 'accent');
    const borderColor = useThemeColor({}, 'border');
    const cardBg = useThemeColor({}, 'card');
    const secondaryColor = useThemeColor({}, 'secondary');

    return (
        <ThemedView style={styles.container}>
            <ScreenHeader title={username} leftAction="back" />

            {/* Tab Bar */}
            <View style={[styles.tabBar, { borderBottomColor: borderColor }]}>
                {RELATION_TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    return (
                        <Pressable
                            key={tab.key}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isActive }}
                            style={[
                                styles.tabItem,
                                isActive && { borderBottomColor: accentColor, borderBottomWidth: 2 },
                            ]}
                            onPress={() => setActiveTab(tab.key)}
                        >
                            <ThemedText
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.8}
                                style={[
                                    styles.tabLabel,
                                    { color: isActive ? accentColor : secondaryColor },
                                ]}
                            >
                                {loading ? tab.label : `${tab.label} · ${counts[tab.key]}`}
                            </ThemedText>
                        </Pressable>
                    );
                })}
            </View>

            {loading ? (
                <View style={styles.emptyState}>
                    <ActivityIndicator size="small" color={accentColor} />
                </View>
            ) : activeTab === 'following-gyms' ? (
                <FlatList<FollowedGymItem>
                    data={followedGyms}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item: gym }) => (
                        <Pressable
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
                    )}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <ThemedText style={{ color: secondaryColor }}>
                                {EMPTY_MESSAGES['following-gyms']}
                            </ThemedText>
                        </View>
                    }
                />
            ) : (
                <FlatList
                    data={relations}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={styles.cardWrapper}>
                            <UserFollowCard user={item} fullWidth />
                        </View>
                    )}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <ThemedText style={{ color: secondaryColor }}>
                                {EMPTY_MESSAGES[activeTab]}
                            </ThemedText>
                        </View>
                    }
                />
            )}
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
        justifyContent: 'center',
        minHeight: 44,
        paddingVertical: 12,
        paddingHorizontal: 6,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
    },
    emptyState: {
        padding: 30,
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
    },
    cardWrapper: {
        marginBottom: 12,
    },
    gymRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        minHeight: 64,
        marginBottom: 10,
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
