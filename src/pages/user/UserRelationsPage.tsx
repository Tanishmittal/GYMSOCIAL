import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { UserFollowCard } from '@/pages/discover/_widgets/user-follow-card';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useUserRelationsPage } from './useUserRelationsPage';

export function UserRelationsPage() {
    const { username, activeTab, setActiveTab, relations, loading } = useUserRelationsPage();

    const accentColor = useThemeColor({}, 'accent');
    const borderColor = useThemeColor({}, 'border');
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
                renderItem={({ item }) => (
                    <View style={styles.cardWrapper}>
                        <UserFollowCard user={item} fullWidth />
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    !loading ? (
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
    }
});
