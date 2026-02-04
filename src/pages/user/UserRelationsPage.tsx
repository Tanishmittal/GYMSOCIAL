import { ThemedText } from '@/elements/themed-text';
import { ThemedView } from '@/elements/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { UserFollowCard } from '@/pages/discover/_widgets/user-follow-card';
import { ScreenHeader } from '@/widgets/headers';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useUserRelationsPage } from './useUserRelationsPage';

const MOCK_RELATIONS = [
    { id: 'u1', name: 'Coach Sarah', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200', mutualCount: 12 },
    { id: 'u2', name: 'Mike P.', avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=400', mutualCount: 8 },
    { id: 'u3', name: 'Flex Gym', avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200', mutualCount: 15 },
    { id: 'u4', name: 'Jessica R.', avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200', mutualCount: 5 },
];

export function UserRelationsPage() {
    const { username, activeTab, setActiveTab } = useUserRelationsPage();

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
                            {tab === 'followers' ? '1.2k Followers' : '412 Following'}
                        </ThemedText>
                    </Pressable>
                ))}
            </View>

            <FlatList
                data={MOCK_RELATIONS}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View style={styles.cardWrapper}>
                        <UserFollowCard user={item} fullWidth />
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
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
