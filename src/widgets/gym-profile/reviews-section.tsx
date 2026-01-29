import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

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
                        <ThemedText style={styles.title}>Reviews & Ratings</ThemedText>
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
                            <Image source={{ uri: review.userAvatar }} style={styles.avatar} />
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
        marginTop: 24,
        paddingHorizontal: 20,
    },
    header: {
        marginBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    ratingSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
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
        padding: 16,
        borderRadius: 16,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
    },
    userMeta: {
        marginLeft: 12,
    },
    userName: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    stars: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        marginTop: 2,
    },
    date: {
        fontSize: 12,
        color: '#667085',
        marginLeft: 8,
    },
    comment: {
        fontSize: 14,
        color: '#667085',
        marginTop: 12,
        lineHeight: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    writeButton: {
        borderWidth: 1,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
    },
    writeButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
    }
});
