import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface Review {
    id: string;
    userName: string;
    userAvatar: string;
    rating: number;
    comment: string;
    date: string;
}

interface ReviewsSectionProps {
    gymId: string;
    reviews: Review[];
    averageRating: number;
    totalReviews: number;
}

export function ReviewsSection({
    gymId,
    reviews,
    averageRating,
    totalReviews,
}: ReviewsSectionProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const backgroundColor = useThemeColor({}, 'background');
    const cardBg = useThemeColor({}, 'card');
    const border = useThemeColor({}, 'border');
    const secondaryText = useThemeColor({}, 'secondary');
    const router = useRouter();

    return (
        <View style={styles.container}>
            <View style={[styles.sectionCard, { backgroundColor: cardBg, borderColor: border }]}>
                {/* Header Summary */}
                <View style={styles.headerRow}>
                    <View style={styles.titleWithIcon}>
                        <IconSymbol name="star.fill" size={16} color="#FFB800" />
                        <ThemedText style={styles.categoryTitle}>
                            Member Reviews ({totalReviews})
                        </ThemedText>
                    </View>
                    <TouchableOpacity
                        onPress={() => router.push(`/gym/${gymId}/review` as any)}
                        style={[styles.actionPill, { backgroundColor: 'rgba(255,94,58,0.15)' }]}
                    >
                        <IconSymbol name="pencil" size={12} color={primaryColor} />
                        <ThemedText style={[styles.actionPillText, { color: primaryColor }]}>
                            Write Review
                        </ThemedText>
                    </TouchableOpacity>
                </View>

                {/* Rating Banner */}
                <View style={[styles.ratingBanner, { backgroundColor: 'rgba(255,184,0,0.08)', borderColor: 'rgba(255,184,0,0.2)' }]}>
                    <View style={styles.ratingScoreBox}>
                        <ThemedText style={styles.ratingBigNumber}>
                            {averageRating > 0 ? averageRating.toFixed(1) : '—'}
                        </ThemedText>
                        <View style={styles.starRow}>
                            {[1, 2, 3, 4, 5].map(star => (
                                <IconSymbol
                                    key={star}
                                    name="star.fill"
                                    size={14}
                                    color={star <= Math.round(averageRating) ? '#FFB800' : 'rgba(255,255,255,0.2)'}
                                />
                            ))}
                        </View>
                        <ThemedText style={[styles.ratingSubtext, { color: secondaryText }]}>
                            {totalReviews} community {totalReviews === 1 ? 'rating' : 'ratings'}
                        </ThemedText>
                    </View>
                </View>

                {/* Reviews List */}
                {reviews.length > 0 ? (
                    <View style={{ gap: 10 }}>
                        {reviews.map(review => (
                            <View
                                key={review.id}
                                style={[
                                    styles.reviewCard,
                                    {
                                        backgroundColor: 'rgba(255,255,255,0.03)',
                                        borderColor: border,
                                    },
                                ]}
                            >
                                <View style={styles.userInfo}>
                                    <Avatar uri={review.userAvatar} size={38} />
                                    <View style={styles.userMeta}>
                                        <ThemedText style={styles.userName}>
                                            {review.userName || 'Member'}
                                        </ThemedText>
                                        <View style={styles.starRow}>
                                            {[1, 2, 3, 4, 5].map(i => (
                                                <IconSymbol
                                                    key={i}
                                                    name="star.fill"
                                                    size={11}
                                                    color={i <= review.rating ? '#FFB800' : 'rgba(255,255,255,0.15)'}
                                                />
                                            ))}
                                            <ThemedText style={[styles.reviewDate, { color: secondaryText }]}>
                                                {review.date}
                                            </ThemedText>
                                        </View>
                                    </View>
                                </View>
                                <ThemedText style={[styles.reviewComment, { color: secondaryText }]}>
                                    {review.comment}
                                </ThemedText>
                            </View>
                        ))}
                    </View>
                ) : (
                    <ThemedText style={[styles.emptyNote, { color: secondaryText }]}>
                        No reviews posted yet. Be the first to share your experience!
                    </ThemedText>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingTop: 12,
        minHeight: 250,
    },
    sectionCard: {
        borderRadius: 20,
        borderWidth: 1,
        padding: 18,
        gap: 14,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    titleWithIcon: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    categoryTitle: {
        fontSize: 15.5,
        fontWeight: '800',
        letterSpacing: -0.2,
    },
    actionPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
    },
    actionPillText: {
        fontSize: 12,
        fontWeight: '800',
    },
    ratingBanner: {
        borderRadius: 18,
        borderWidth: 1,
        padding: 16,
        alignItems: 'center',
    },
    ratingScoreBox: {
        alignItems: 'center',
        gap: 4,
    },
    ratingBigNumber: {
        fontSize: 30,
        fontWeight: '900',
    },
    starRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    ratingSubtext: {
        fontSize: 11.5,
        fontWeight: '600',
        marginTop: 2,
    },
    reviewCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 14,
        gap: 8,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    userMeta: {
        flex: 1,
    },
    userName: {
        fontSize: 13.5,
        fontWeight: '800',
    },
    reviewDate: {
        fontSize: 11,
        marginLeft: 6,
    },
    reviewComment: {
        fontSize: 13,
        lineHeight: 20,
    },
    emptyNote: {
        fontSize: 13,
        fontStyle: 'italic',
        marginTop: 2,
    },
});

