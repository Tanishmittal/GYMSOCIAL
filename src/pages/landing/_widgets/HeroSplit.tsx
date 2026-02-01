import { IconSymbol } from '@/elements/icon-symbol';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AvatarButton } from './AvatarButton';

const PHONE_WIDTH = 280;
const PHONE_HEIGHT = 580;

const FEED_DATA = [
    { id: 1, user: "alex_strength", msg: "New squat PR! 405lbs 🚀", img: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=400", height: 400 },
    { id: 2, user: "sarah_lifts", msg: "Morning crew checking in", img: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=400", height: 360 },
    { id: 3, user: "gym_shark", msg: "Summer shred loading...", img: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=400", height: 400 },
    { id: 4, user: "power_duo", msg: "Partner workout complete!", img: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?q=80&w=400", height: 400 },
];

// Total height of one set of cards (sum of heights + margins)
const SINGLE_SET_HEIGHT = FEED_DATA.reduce((acc, curr) => acc + curr.height + 2, 0);

export function HeroSplit({ onJoinClick }: { onJoinClick?: () => void }) {
    const { width, height } = useWindowDimensions();
    const isDesktop = width >= 1024;

    const scrollY = useSharedValue(0);
    const pullup = useSharedValue(0); // 0 = Hanging (Down), 1 = Pulled Up (Top)

    useEffect(() => {
        // Feed scrolling - Marquee style
        scrollY.value = withRepeat(
            withTiming(-SINGLE_SET_HEIGHT, {
                duration: SINGLE_SET_HEIGHT * 20, // Proportional duration for consistent speed
                easing: Easing.linear
            }),
            -1,
            false
        );

        // Pull Up Animation Loop
        pullup.value = withRepeat(
            // Sequence: Start 0 (Down).
            withSequence(
                withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1)) }), // Explode Up
                withDelay(400, withTiming(0, { duration: 1000, easing: Easing.inOut(Easing.quad) })), // Slow eccentric down
                withDelay(500, withTiming(0, { duration: 0 })) // Rest at bottom
            ),
            -1,
            false
        );
    }, []);

    const feedStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: scrollY.value }]
    }));

    return (
        <View style={[styles.container, { minHeight: Math.min(height, 900) }]}>
            <View style={[styles.content, isDesktop ? styles.contentDesktop : styles.contentMobile]}>

                {/* LEFT: Typography */}
                <View style={styles.left}>
                    <View style={[styles.badge]}>
                        <View style={styles.liveDot} />
                        <Text style={styles.badgeText}>LIVE COMMUNITY</Text>
                    </View>

                    <Animated.Text entering={FadeInUp.duration(800)} style={styles.headline}>
                        Train Connected{'\n'}
                        <Text style={{ color: '#BBB' }}>Not Alone.</Text>
                    </Animated.Text>

                    <Animated.Text entering={FadeInUp.duration(800).delay(200)} style={styles.subhead}>
                        The first social network built exclusively for lifters. Share PRs, find spotters, and climb the leaderboard.
                    </Animated.Text>

                    <Animated.View entering={FadeInUp.duration(800).delay(400)} style={styles.ctaRow}>
                        <AvatarButton
                            text="JOIN THE CLUB"
                            style={{ backgroundColor: '#000' }}
                            primary={false}
                            onPress={() => onJoinClick && onJoinClick()}
                        />

                        <View style={styles.statBox}>
                            <View style={styles.avatarPile}>
                                <Image source={{ uri: 'https://i.pravatar.cc/100?img=11' }} style={styles.pileAvatar} />
                                <Image source={{ uri: 'https://i.pravatar.cc/100?img=12' }} style={[styles.pileAvatar, { marginLeft: -12 }]} />
                                <Image source={{ uri: 'https://i.pravatar.cc/100?img=13' }} style={[styles.pileAvatar, { marginLeft: -12 }]} />
                            </View>
                            <Text style={styles.statText}>+420k Members</Text>
                        </View>
                    </Animated.View>
                </View>

                {/* RIGHT: Phone & Floating Elements */}
                <View style={styles.right}>
                    {/* Background Grid (relative to this container) */}
                    <GridOverlay />

                    <Phone feedStyle={feedStyle} />

                    {/* Floating Social Cards */}
                    <FloatingSocialCard
                        icon="trophy.fill"
                        color="#F59E0B"
                        title="New Squat PR"
                        subtitle="245 lbs • Just now"
                        delay={0}
                        offsetY={-180}
                        offsetX={-140}
                    />
                    <FloatingSocialCard
                        icon="flame.fill"
                        color="#EF4444"
                        title="Trending Routine"
                        subtitle="Leg Day Killer 🔥"
                        delay={1000}
                        offsetY={200}
                        offsetX={150}
                    />
                    <FloatingSocialCard
                        icon="person.3.fill"
                        color="#3B82F6"
                        title="Active Now"
                        subtitle="1,420 lifters online"
                        delay={2000}
                        offsetY={-50}
                        offsetX={160}
                    />
                </View>

            </View>
        </View>
    );
}

function GridOverlay() {
    return (
        <View style={styles.gridContainer} pointerEvents="none">
            {[...Array(8)].map((_, i) => (
                <View key={`v-${i}`} style={[styles.gridLineV, { left: `${(i + 1) * 12.5}%` }]} />
            ))}
            {[...Array(12)].map((_, i) => (
                <View key={`h-${i}`} style={[styles.gridLineH, { top: `${(i + 1) * 8.33}%` }]} />
            ))}
        </View>
    );
}

function FloatingSocialCard({ icon, color, title, subtitle, delay, offsetX, offsetY }: any) {
    const float = useSharedValue(0);
    const opacity = useSharedValue(0);

    useEffect(() => {
        opacity.value = withDelay(delay, withTiming(1, { duration: 1000 }));
        float.value = withDelay(delay, withRepeat(
            withSequence(
                withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
                withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
        ));
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [
            { translateX: offsetX },
            { translateY: offsetY + float.value * 20 },
        ]
    }));

    return (
        <Animated.View style={[styles.socialCard, animatedStyle]}>
            <View style={[styles.socialIconBox, { backgroundColor: color + '15' }]}>
                <IconSymbol name={icon} size={20} color={color} />
            </View>
            <View>
                <Text style={styles.socialTitle}>{title}</Text>
                <Text style={styles.socialSubtitle}>{subtitle}</Text>
            </View>
        </Animated.View>
    )
}

function Phone({ feedStyle }: any) {
    // Subtle float animation for the phone itself
    const floatAnim = useSharedValue(0);
    useEffect(() => {
        floatAnim.value = withRepeat(
            withSequence(
                withTiming(-10, { duration: 3000, easing: Easing.inOut(Easing.quad) }),
                withTiming(10, { duration: 3000, easing: Easing.inOut(Easing.quad) })
            ),
            -1,
            true
        );
    }, []);

    const style = useAnimatedStyle(() => ({
        transform: [{ translateY: floatAnim.value }]
    }));

    return (
        <Animated.View style={[styles.phoneFrame, style]}>
            <View style={styles.notch} />
            <Animated.View style={[styles.feed, feedStyle]}>
                {/* Render two sets of data for seamless looping */}
                {[...FEED_DATA, ...FEED_DATA].map((item, idx) => (
                    <FeedCard
                        key={`${item.id}-${idx}`}
                        user={item.user}
                        msg={item.msg}
                        img={item.img}
                        height={item.height}
                    />
                ))}
            </Animated.View>
            <LinearGradient
                colors={['rgba(255,255,255,0.8)', 'transparent', 'rgba(255,255,255,0.8)']}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
            />
        </Animated.View>
    )
}

function FeedCard({ user, msg, img, height = 400 }: any) {
    return (
        <View style={[styles.feedCard, { height }]}>
            <Image source={{ uri: img }} style={styles.feedImg} resizeMode="cover" />
            <View style={styles.feedCardOverlay}>
                <Text style={styles.feedUser}>@{user}</Text>
                <Text style={styles.feedMsg}>{msg}</Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
        paddingTop: 40,
    },
    content: {
        width: '100%',
        maxWidth: 1200,
        alignSelf: 'center',
        paddingHorizontal: 24,
    },
    contentDesktop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 60,
    },
    contentMobile: {
        flexDirection: 'column',
        gap: 80,
    },
    left: {
        flex: 1,
        maxWidth: 600,
    },
    right: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: 800,
        position: 'relative',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#F5F5F7',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 100,
        alignSelf: 'flex-start',
        marginBottom: 32,
    },
    liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759' },
    badgeText: { fontSize: 12, fontWeight: 'bold', color: '#666', letterSpacing: 0.5 },
    headline: { fontSize: 80, fontWeight: '900', color: '#000', lineHeight: 80, letterSpacing: -3, marginBottom: 32 },
    subhead: { fontSize: 20, color: '#666', lineHeight: 32, marginBottom: 48 },
    ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 32, flexWrap: 'wrap' },
    statBox: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatarPile: { flexDirection: 'row' },
    pileAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#FFF' },
    statText: { fontWeight: 'bold', fontSize: 14 },

    // Phone Styles
    phoneFrame: {
        width: '60%',
        height: '80%',
        backgroundColor: '#FFF',
        borderRadius: 48,
        borderWidth: 8,
        borderColor: '#111',
        overflow: 'hidden',
        zIndex: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.1,
        shadowRadius: 30,
    },
    notch: {
        position: 'absolute',
        top: 0,
        left: '50%',
        transform: [{ translateX: -50 }],
        width: 100,
        height: 24,
        backgroundColor: '#111',
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        zIndex: 20,
    },
    feed: { width: '100%' },
    feedCard: { width: '100%', position: 'relative' },
    feedImg: { width: '100%', height: '100%' },
    feedCardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, backgroundColor: 'rgba(0,0,0,0.3)' },
    feedUser: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
    feedMsg: { color: '#FFF', fontSize: 12 },

    // Premium UI Styles
    gridContainer: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 0,
    },
    gridLineV: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 1,
        backgroundColor: '#000',
        opacity: 0.04,
    },
    gridLineH: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 1,
        backgroundColor: '#000',
        opacity: 0.04,
    },
    socialCard: {
        position: 'absolute',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        padding: 12,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        zIndex: 30,
        minWidth: 180,
        borderWidth: 1,
        borderColor: '#F2F4F7',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
        elevation: 10,
    },
    socialIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    socialTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#101828',
    },
    socialSubtitle: {
        fontSize: 11,
        color: '#667085',
    },
});
