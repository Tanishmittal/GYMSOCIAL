import { PRIVACY_POLICY_URL } from '@/constants/config';
import { GymSocialLogo } from '@/elements/gym-social-logo';
import { ThemedText } from '@/elements/themed-text';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import {
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    View,
    useWindowDimensions,
} from 'react-native';
import Animated, {
    Easing,
    FadeInDown,
    FadeInUp,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PHOTO_SELFIE = require('@/assets/images/landing-social-selfie.jpg');
const PHOTO_CHALK = require('@/assets/images/landing-social-chalk.jpg');
const PHOTO_STRETCH = require('@/assets/images/landing-social-stretch.jpg');
const PHOTO_PARTNERS = require('@/assets/images/landing-hero.jpg');

interface FeedTile {
    id: string;
    source: number;
    height: number;
    isReel?: boolean;
}

const COLUMN_LEFT: FeedTile[] = [
    { id: 'l1', source: PHOTO_CHALK, height: 210 },
    { id: 'l2', source: PHOTO_SELFIE, height: 185, isReel: true },
    { id: 'l3', source: PHOTO_STRETCH, height: 200 },
];

const COLUMN_CENTER: FeedTile[] = [
    { id: 'c1', source: PHOTO_SELFIE, height: 225 },
    { id: 'c2', source: PHOTO_PARTNERS, height: 210, isReel: true },
    { id: 'c3', source: PHOTO_CHALK, height: 190 },
];

const COLUMN_RIGHT: FeedTile[] = [
    { id: 'r1', source: PHOTO_STRETCH, height: 195 },
    { id: 'r2', source: PHOTO_PARTNERS, height: 220 },
    { id: 'r3', source: PHOTO_SELFIE, height: 200, isReel: true },
];

const TILE_GAP = 10;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface MarqueeColumnProps {
    tiles: FeedTile[];
    direction: 'up' | 'down';
    durationMs: number;
    width: number;
}

function MarqueeColumn({ tiles, direction, durationMs, width }: MarqueeColumnProps) {
    const loopHeight = tiles.reduce((sum, tile) => sum + tile.height + TILE_GAP, 0);
    const offset = useSharedValue(direction === 'up' ? 0 : -loopHeight);

    useEffect(() => {
        offset.value = direction === 'up' ? 0 : -loopHeight;
        offset.value = withRepeat(
            withTiming(direction === 'up' ? -loopHeight : 0, {
                duration: durationMs,
                easing: Easing.linear,
            }),
            -1,
            false
        );
    }, [direction, durationMs, loopHeight, offset]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: offset.value }],
    }));

    const doubled = [...tiles, ...tiles];

    return (
        <View style={[styles.columnViewport, { width }]}>
            <Animated.View style={[styles.columnTrack, animatedStyle]}>
                {doubled.map((tile, index) => (
                    <View
                        key={`${tile.id}-${index}`}
                        style={[styles.feedTile, { width, height: tile.height }]}
                    >
                        <Image
                            source={tile.source}
                            contentFit="cover"
                            contentPosition="top"
                            style={StyleSheet.absoluteFill}
                        />
                        <View pointerEvents="none" style={styles.tileBorder} />
                        {tile.isReel ? (
                            <View pointerEvents="none" style={styles.reelIndicator}>
                                <Ionicons name="play" size={10} color="#FFFFFF" />
                            </View>
                        ) : null}
                    </View>
                ))}
            </Animated.View>
        </View>
    );
}

interface ActionButtonProps {
    label: string;
    variant: 'primary' | 'secondary';
    onPress: () => void;
    trailingIcon?: keyof typeof Ionicons.glyphMap;
}

function ActionButton({ label, variant, onPress, trailingIcon }: ActionButtonProps) {
    const scale = useSharedValue(1);
    const shimmerX = useSharedValue(-160);
    const isPrimary = variant === 'primary';

    useEffect(() => {
        if (!isPrimary) return;
        shimmerX.value = withRepeat(
            withSequence(
                withDelay(1500, withTiming(380, { duration: 1100, easing: Easing.inOut(Easing.ease) })),
                withTiming(-160, { duration: 0 })
            ),
            -1,
            false
        );
    }, [isPrimary, shimmerX]);

    const pressStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const shimmerStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: shimmerX.value }, { skewX: '-20deg' }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.97, { damping: 18, stiffness: 320 });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, { damping: 18, stiffness: 320 });
    };

    const handlePress = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
        onPress();
    };

    return (
        <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[
                styles.buttonBase,
                isPrimary ? styles.primaryBtn : styles.secondaryBtn,
                pressStyle,
            ]}
        >
            {isPrimary ? (
                <Animated.View pointerEvents="none" style={[styles.shimmer, shimmerStyle]}>
                    <LinearGradient
                        colors={['rgba(255,255,255,0)', 'rgba(9,9,11,0.1)', 'rgba(255,255,255,0)']}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={StyleSheet.absoluteFill}
                    />
                </Animated.View>
            ) : null}

            <ThemedText style={isPrimary ? styles.primaryBtnText : styles.secondaryBtnText}>
                {label}
            </ThemedText>
            {trailingIcon ? (
                <Ionicons
                    name={trailingIcon}
                    size={18}
                    color={isPrimary ? '#09090B' : '#FFFFFF'}
                    style={styles.buttonIcon}
                />
            ) : null}
        </AnimatedPressable>
    );
}

export function NativeLandingPage() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();

    // Calculate column widths for a full-bleed 3-column angled social wall
    const wallWidth = Math.min(width * 1.18, 560);
    const columnWidth = Math.floor((wallWidth - TILE_GAP * 2) / 3);

    return (
        <View style={styles.container}>
            <StatusBar style="light" />

            {/* Full-bleed angled auto-scrolling 3-column social feed wall */}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wallContainer]}>
                <View style={styles.angledWall}>
                    <MarqueeColumn
                        tiles={COLUMN_LEFT}
                        direction="up"
                        durationMs={26000}
                        width={columnWidth}
                    />
                    <MarqueeColumn
                        tiles={COLUMN_CENTER}
                        direction="down"
                        durationMs={30000}
                        width={columnWidth}
                    />
                    <MarqueeColumn
                        tiles={COLUMN_RIGHT}
                        direction="up"
                        durationMs={24000}
                        width={columnWidth}
                    />
                </View>

                {/* Top brand legibility fade */}
                <LinearGradient
                    colors={['rgba(5,5,7,0.78)', 'rgba(5,5,7,0.22)', 'rgba(5,5,7,0)']}
                    locations={[0, 0.16, 0.34]}
                    style={StyleSheet.absoluteFill}
                />

                {/* Smooth bottom fade for crisp copy & CTA buttons */}
                <LinearGradient
                    colors={[
                        'rgba(5,5,7,0)',
                        'rgba(5,5,7,0.25)',
                        'rgba(5,5,7,0.78)',
                        'rgba(5,5,7,0.96)',
                        '#050507',
                    ]}
                    locations={[0.32, 0.48, 0.62, 0.76, 1]}
                    style={StyleSheet.absoluteFill}
                />
            </View>

            <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.scrollContent,
                    {
                        paddingTop: insets.top + 14,
                        paddingBottom: Math.max(insets.bottom, 16) + 10,
                    },
                ]}
            >
                <View style={styles.inner}>
                    {/* Top Brand Header */}
                    <Animated.View
                        entering={FadeInDown.duration(650).delay(80)}
                        style={styles.topBar}
                    >
                        <GymSocialLogo
                            variant="horizontal"
                            size={34}
                            color="#FFFFFF"
                            textColor="#FFFFFF"
                            textStyle={styles.brandWordmark}
                        />
                    </Animated.View>

                    {/* Open showcase space for the live scrolling social wall */}
                    <View pointerEvents="none" style={styles.wallSpacer} />

                    {/* Bottom Copy & Action Deck */}
                    <View style={styles.bottomDeck}>
                        <Animated.View entering={FadeInUp.duration(650).delay(180)}>
                            <ThemedText style={styles.eyebrow}>
                                GYM · FITNESS · SOCIAL
                            </ThemedText>
                        </Animated.View>

                        <Animated.View entering={FadeInUp.duration(700).delay(280)}>
                            <ThemedText style={styles.headline}>
                                Find your crew.{'\n'}
                                <ThemedText style={styles.headlineMuted}>
                                    Share every rep.
                                </ThemedText>
                            </ThemedText>
                        </Animated.View>

                        <Animated.View entering={FadeInUp.duration(650).delay(380)}>
                            <ThemedText style={styles.subhead}>
                                Post workouts, follow local gyms, and stay connected with the people you train with.
                            </ThemedText>
                        </Animated.View>

                        <Animated.View
                            entering={FadeInUp.duration(700).delay(500)}
                            style={styles.ctaGroup}
                        >
                            <ActionButton
                                label="Get Started"
                                variant="primary"
                                trailingIcon="arrow-forward"
                                onPress={() =>
                                    router.push({
                                        pathname: '/(auth)/login',
                                        params: { mode: 'signup' },
                                    })
                                }
                            />

                            <ActionButton
                                label="I already have an account"
                                variant="secondary"
                                onPress={() =>
                                    router.push({
                                        pathname: '/(auth)/login',
                                        params: { mode: 'login' },
                                    })
                                }
                            />

                            <Pressable
                                accessibilityRole="link"
                                accessibilityLabel="Privacy Policy"
                                hitSlop={10}
                                onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
                                style={styles.legalLink}
                            >
                                <ThemedText style={styles.disclaimerText}>
                                    By continuing, you agree to our{' '}
                                    <ThemedText style={styles.disclaimerLink}>
                                        Privacy Policy
                                    </ThemedText>
                                </ThemedText>
                            </Pressable>
                        </Animated.View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#050507',
    },
    wallContainer: {
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    angledWall: {
        flexDirection: 'row',
        gap: TILE_GAP,
        marginTop: -90,
        transform: [{ rotate: '-5deg' }],
    },
    columnViewport: {
        height: 780,
        overflow: 'hidden',
    },
    columnTrack: {
        gap: TILE_GAP,
    },
    feedTile: {
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#141418',
    },
    tileBorder: {
        ...StyleSheet.absoluteFill,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
    },
    reelIndicator: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(0, 0, 0, 0.48)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.22)',
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        alignItems: 'center',
    },
    inner: {
        flex: 1,
        width: '100%',
        maxWidth: 440,
        justifyContent: 'space-between',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 44,
    },
    brandWordmark: {
        fontSize: 18,
        fontWeight: '800',
        letterSpacing: -0.4,
    },
    wallSpacer: {
        flex: 1,
        minHeight: 200,
    },
    bottomDeck: {
        width: '100%',
        paddingTop: 12,
    },
    eyebrow: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.8,
        color: 'rgba(255, 255, 255, 0.65)',
        marginBottom: 10,
    },
    headline: {
        fontSize: 38,
        fontWeight: '900',
        lineHeight: 42,
        letterSpacing: -1.4,
        color: '#FFFFFF',
        marginBottom: 12,
    },
    headlineMuted: {
        fontSize: 38,
        fontWeight: '900',
        lineHeight: 42,
        letterSpacing: -1.4,
        color: 'rgba(255, 255, 255, 0.58)',
    },
    subhead: {
        fontSize: 15,
        lineHeight: 22,
        color: 'rgba(255, 255, 255, 0.74)',
        maxWidth: 340,
        marginBottom: 24,
    },
    ctaGroup: {
        width: '100%',
        gap: 11,
    },
    buttonBase: {
        width: '100%',
        height: 56,
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 24,
        overflow: 'hidden',
    },
    primaryBtn: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 4,
    },
    shimmer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 90,
    },
    primaryBtnText: {
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: -0.2,
        color: '#09090B',
    },
    secondaryBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.09)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.24)',
    },
    secondaryBtnText: {
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: -0.1,
        color: '#FFFFFF',
    },
    buttonIcon: {
        marginLeft: 8,
    },
    legalLink: {
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    disclaimerText: {
        fontSize: 12,
        textAlign: 'center',
        color: 'rgba(255, 255, 255, 0.54)',
    },
    disclaimerLink: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(255, 255, 255, 0.9)',
        textDecorationLine: 'underline',
    },
});
