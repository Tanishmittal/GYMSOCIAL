import { Avatar } from '@/elements/avatar';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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

export function ReviewsSection({ gymId, reviews, averageRating, totalReviews }: ReviewsSectionProps) {
    const router = useRouter();
    const primary = useThemeColor({}, 'primary');
    const background = useThemeColor({}, 'background');
    const badge = useThemeColor({}, 'badgeBg');
    const border = useThemeColor({}, 'border');
    const secondary = useThemeColor({}, 'secondary');
    const ratingAvailable = Number.isFinite(averageRating) && averageRating > 0;

    const writeReview = () => router.push({ pathname: '/gym/[id]/review', params: { id: gymId } });

    return (
        <View style={styles.section}>
            <View style={[styles.summary, { backgroundColor: badge }]}>
                <View style={styles.summaryDetails}>
                    <ThemedText accessibilityRole="header" style={styles.heading}>Gym reviews</ThemedText>
                    {ratingAvailable && (
                        <View style={styles.scoreRow} accessible accessibilityLabel={`Average rating ${averageRating.toFixed(1)} out of 5`}>
                            <IconSymbol name="star.fill" size={21} color="#D99000" />
                            <ThemedText style={styles.average}>{averageRating.toFixed(1)}</ThemedText>
                            <ThemedText style={[styles.detail, { color: secondary }]}>/ 5</ThemedText>
                        </View>
                    )}
                    <ThemedText style={[styles.detail, { color: secondary }]}>
                        {totalReviews === 0 ? 'No reviews yet' : totalReviews >= 50
                            ? `${totalReviews} reviews shown`
                            : `${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'}`}
                    </ThemedText>
                </View>
                <Pressable accessibilityRole="button" onPress={writeReview}
                    style={({ pressed }) => [styles.writeButton, { backgroundColor: primary, opacity: pressed ? 0.75 : 1 }]}>
                    <IconSymbol name="pencil" size={15} color={background} />
                    <ThemedText style={[styles.buttonLabel, { color: background }]}>Write review</ThemedText>
                </Pressable>
            </View>

            {reviews.length === 0 ? (
                <ThemedText style={[styles.empty, { color: secondary }]}>Be the first to share your experience at this gym.</ThemedText>
            ) : (
                <View>
                    {reviews.map((review, index) => (
                        <View key={review.id} style={[
                            styles.review,
                            index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: border },
                        ]}>
                            <View style={styles.reviewHeader}>
                                <Avatar source={review.userAvatar} name={review.userName || 'Member'} size={38} />
                                <View style={styles.reviewIdentity}>
                                    <ThemedText style={styles.author} numberOfLines={1}>{review.userName || 'Member'}</ThemedText>
                                    {!!review.date && <ThemedText style={[styles.detail, { color: secondary }]}>{review.date}</ThemedText>}
                                </View>
                                <View style={[styles.ratingChip, { backgroundColor: badge }]} accessible accessibilityLabel={`Rated ${review.rating} out of 5`}>
                                    <IconSymbol name="star.fill" size={13} color="#D99000" />
                                    <ThemedText style={styles.buttonLabel}>{review.rating}</ThemedText>
                                </View>
                            </View>
                            {!!review.comment?.trim() && <ThemedText style={styles.comment}>{review.comment.trim()}</ThemedText>}
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    section: { paddingTop: 8, paddingBottom: 20, gap: 10 },
    summary: { padding: 16, borderRadius: 18, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
    summaryDetails: { flex: 1, minWidth: 132, gap: 4 },
    heading: { fontSize: 16, lineHeight: 21, fontWeight: '800' },
    scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    average: { fontSize: 29, lineHeight: 35, fontWeight: '800', fontVariant: ['tabular-nums'] },
    detail: { fontSize: 12, lineHeight: 17 },
    writeButton: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
    buttonLabel: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
    review: { paddingVertical: 14, gap: 10 },
    reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    reviewIdentity: { flex: 1, minWidth: 0 },
    author: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
    ratingChip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
    comment: { fontSize: 14, lineHeight: 21 },
    empty: { fontSize: 14, lineHeight: 20, paddingVertical: 8 },
});
