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

export function ReviewsSection({ gymId, reviews, averageRating, totalReviews }: ReviewsSectionProps) {
    const primaryColor = useThemeColor({}, 'primary');
    const cardBg = useThemeColor({}, 'card');
    const router = useRouter();

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.row}>
                    <View>
                        <View style={styles.ratingSummary}>
                            <IconSymbol name="star.fill" size={16} color="#FFB800" />
                            <ThemedText style={styles.ratingValue}>{averageRating}</ThemedText>
                            <ThemedText style={styles.totalText}>({totalReviews} reviews)</ThemedText>
                        </View>
                    </View>
                    <TouchableOpacity
                        onPress={() => router.push(`/gym/${gymId}/review`)}
                        style={[styles.writeButton, { borderColor: primaryColor }]}
                    >
                        <ThemedText style={[styles.writeButtonText, { color: primaryColor }]}>Write a Review</ThemedText>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.list}>
                {reviews.map((review) => (
                    <View key={review.id} style={[styles.reviewCard, { backgroundColor: cardBg }]}>
                        <View style={styles.userInfo}>
                            <Avatar uri={review.userAvatar} size={36} />
                            <View style={styles.userMeta}>
                                <ThemedText style={styles.userName}>{review.userName}</ThemedText>
                                <View style={styles.stars}>
                                    {[...Array(5)].map((_, i) => (
                                        <IconSymbol
                                            key={i}
                                            name="star.fill"
                                            size={12}
                                            color={i < review.rating ? "#FFB800" : "#EAECF0"}
                                        />
                                    ))}
                                    <ThemedText style={styles.date}>{review.date}</ThemedText>
                                </View>
                            </View>
                        </View>
                        <ThemedText style={styles.comment}>{review.comment}</ThemedText>
                    </View>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
    },
    header: {
        marginBottom: 20,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    ratingSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
    },
    ratingValue: {
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 4,
    },
    totalText: {
        fontSize: 14,
        color: '#667085',
        marginLeft: 4,
    },
    list: {
        gap: 12,
    },
    reviewCard: {
        borderRadius: 20,
        backgroundColor: '#F9FAFB', // Fallback
        borderWidth: 1,
        borderColor: '#EAECF0',
        padding: 12,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userMeta: {
        marginLeft: 14,
    },
    userName: {
        fontSize: 15,
        fontWeight: 'bold',
        letterSpacing: -0.2,
    },
    stars: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        marginTop: 4,
    },
    date: {
        fontSize: 12,
        color: '#667085',
        marginLeft: 8,
    },
    comment: {
        fontSize: 14,
        color: '#475569',
        lineHeight: 22,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    writeButton: {
        borderWidth: 1.5,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 12,
    },
    writeButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
    }
});
