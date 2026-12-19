import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

interface HeroSpotlightProps {
    title: string;
    subtitle?: string;
    category?: string;
    participantsCount?: number;
    challengeId?: string;
    onPress?: () => void;
}

export function HeroSpotlight({
    title,
    subtitle,
    category = 'FEATURED CHALLENGE',
    participantsCount,
    challengeId,
    onPress,
}: HeroSpotlightProps) {
    const router = useRouter();

    if (!title) return null;

    const handlePress = () => {
        if (onPress) {
            onPress();
        } else if (challengeId) {
            router.push({ pathname: '/challenge/[id]', params: { id: challengeId } });
        } else {
            router.push('/arena');
        }
    };

    return (
        <TouchableOpacity
            style={styles.container}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={`View challenge: ${title}`}
            onPress={handlePress}
        >
            <LinearGradient
                colors={['#FF5E3A', '#FF2A6D', '#050505']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradient}
            >
                <View style={styles.content}>
                    <View style={styles.topRow}>
                        <View style={styles.categoryPill}>
                            <IconSymbol name="flame.fill" size={12} color="#FFF" />
                            <ThemedText style={styles.categoryText}>{category}</ThemedText>
                        </View>
                        <View style={styles.badgePill}>
                            <ThemedText style={styles.badgeText}>TRENDING</ThemedText>
                        </View>
                    </View>

                    <View style={styles.mainInfo}>
                        <ThemedText style={styles.title}>{title}</ThemedText>
                        {subtitle ? (
                            <ThemedText numberOfLines={1} style={styles.subtitle}>{subtitle}</ThemedText>
                        ) : null}
                    </View>

                    <View style={styles.footerRow}>
                        {participantsCount !== undefined && participantsCount > 0 ? (
                            <View style={styles.statsContainer}>
                                <IconSymbol name="person.2.fill" size={13} color="rgba(255,255,255,0.85)" />
                                <ThemedText style={styles.statsText}>
                                    {participantsCount.toLocaleString()} athletes joined
                                </ThemedText>
                            </View>
                        ) : (
                            <View />
                        )}
                        <View style={styles.ctaButton}>
                            <ThemedText style={styles.ctaText}>Join</ThemedText>
                            <IconSymbol name="chevron.right" size={12} color="#000" />
                        </View>
                    </View>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: {
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
        marginTop: 4,
        marginBottom: 16,
    },
    gradient: {
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.14)',
        padding: 18,
        minHeight: 145,
    },
    content: {
        flex: 1,
        justifyContent: 'space-between',
        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    categoryPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(0,0,0,0.35)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
    },
    categoryText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.6,
    },
    badgePill: {
        backgroundColor: 'rgba(255,255,255,0.22)',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.35)',
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    mainInfo: {
        gap: 4,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: -0.2,
    },
    subtitle: {
        color: 'rgba(255,255,255,0.85)',
        fontSize: 12.5,
        fontWeight: '500',
        lineHeight: 17,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 4,
    },
    statsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    statsText: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 11.5,
        fontWeight: '600',
    },
    ctaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 18,
        gap: 4,
        minHeight: 36,
    },
    ctaText: {
        color: '#000000',
        fontSize: 12,
        fontWeight: '900',
        letterSpacing: 0.2,
    },
});

