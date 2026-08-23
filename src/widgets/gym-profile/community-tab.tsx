import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { PeopleTab } from '@/widgets/gym-profile/people-tab';
import { ReviewsSection } from '@/widgets/gym-profile/reviews-section';
import { PostGrid } from '@/widgets/shared/post-grid';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

const SUB_TABS = ['Posts', 'People', 'Reviews'] as const;
type CommunitySubTab = (typeof SUB_TABS)[number];

interface CommunityTabProps {
    gymId: string;
    isOwner: boolean;
    initialTrainers: any[];
    members: any[];
    pendingRequests: any[];
    reviews: any[];
    rating?: number;
    onApproveRequest: (id: string) => void;
    onRejectRequest: (id: string) => void;
    onRemoveMember: (id: string) => void;
}

export function CommunityTab({
    gymId,
    isOwner,
    initialTrainers,
    members,
    pendingRequests,
    reviews,
    rating,
    onApproveRequest,
    onRejectRequest,
    onRemoveMember,
}: CommunityTabProps) {
    const [subTab, setSubTab] = useState<CommunitySubTab>('Posts');

    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');

    const handleSubTabChange = (t: CommunitySubTab) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        setSubTab(t);
    };

    return (
        <View style={styles.container}>
            {/* SUB-TAB SELECTOR */}
            <View style={[styles.subTabContainer, { backgroundColor: cardBg, borderColor: border }]}>
                {SUB_TABS.map(t => {
                    const isActive = subTab === t;
                    let icon = 'bubble.left.and.bubble.right.fill';
                    let count = 0;
                    if (t === 'Posts') icon = 'square.grid.3x3.fill';
                    if (t === 'People') {
                        icon = 'person.2.fill';
                        count = (initialTrainers?.length || 0) + (members?.length || 0);
                    }
                    if (t === 'Reviews') {
                        icon = 'star.fill';
                        count = reviews?.length || 0;
                    }

                    return (
                        <Pressable
                            key={t}
                            onPress={() => handleSubTabChange(t)}
                            style={[
                                styles.subTabButton,
                                {
                                    backgroundColor: isActive ? primaryColor : 'transparent',
                                },
                            ]}
                        >
                            <IconSymbol
                                name={icon as any}
                                size={14}
                                color={isActive ? backgroundColor : secondaryText}
                            />
                            <ThemedText
                                style={[
                                    styles.subTabText,
                                    {
                                        color: isActive ? backgroundColor : secondaryText,
                                        fontWeight: isActive ? '700' : '600',
                                    },
                                ]}
                            >
                                {t} {count > 0 ? `(${count})` : ''}
                            </ThemedText>
                        </Pressable>
                    );
                })}
            </View>

            {/* SUB-TAB CONTENT */}
            <View style={styles.contentArea}>
                {subTab === 'Posts' && (
                    <View style={styles.postsWrapper}>
                        <PostGrid gymId={gymId} />
                    </View>
                )}

                {subTab === 'People' && (
                    <PeopleTab
                        gymId={gymId}
                        isOwner={isOwner}
                        initialTrainers={initialTrainers || []}
                        members={members || []}
                        pendingRequests={pendingRequests || []}
                        onApproveRequest={onApproveRequest}
                        onRejectRequest={onRejectRequest}
                        onRemoveMember={onRemoveMember}
                    />
                )}

                {subTab === 'Reviews' && (
                    <ReviewsSection
                        gymId={gymId}
                        reviews={reviews || []}
                        averageRating={rating || 0}
                        totalReviews={reviews ? reviews.length : 0}
                    />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        gap: 16,
        paddingBottom: 32,
    },
    subTabContainer: {
        flexDirection: 'row',
        marginHorizontal: 16,
        padding: 4,
        borderRadius: 12,
        borderWidth: 1,
    },
    subTabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
        borderRadius: 8,
    },
    subTabText: {
        fontSize: 12,
    },
    contentArea: {
        flex: 1,
    },
    postsWrapper: {
        paddingHorizontal: 4,
    },
});
