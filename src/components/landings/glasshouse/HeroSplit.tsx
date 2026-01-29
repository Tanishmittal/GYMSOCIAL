import { IconSymbol } from '@/elements/icon-symbol';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AvatarButton } from './AvatarButton';
import { LANDING_THEME } from './constants';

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

export function HeroSplit() {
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
                        <AvatarButton text="JOIN THE CLUB" style={{ backgroundColor: '#000' }} primary={false} />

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

                {/* RIGHT: Pull Up Character */}
                <View style={styles.right}>
                    <Phone feedStyle={feedStyle} />

                    {/* Bubbles */}
                    <FloatingBubble icon="heart.fill" color="#FF2D55" startX={-60} startY={300} delay={0} />
                    <FloatingBubble icon="bolt.fill" color="#007AFF" startX={280} startY={400} delay={1000} />
                </View>

            </View>
        </View>
    );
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

function FloatingBubble({ icon, color, startX, startY, delay }: any) {
    const opacity = useSharedValue(0);
    useEffect(() => {
        opacity.value = withDelay(delay, withRepeat(
            withSequence(
                withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
                withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
            ), -1, true
        ));
    }, []);
    const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
    return (
        <Animated.View style={[styles.bubble, { left: startX, top: startY }, style]}>
            <IconSymbol name={icon} size={24} color={color} />
        </Animated.View>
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

    bubble: {
        position: 'absolute',
        width: 56,
        height: 56,
        backgroundColor: '#FFF',
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 30,
        ...LANDING_THEME.shadows.floating,
    }
});
