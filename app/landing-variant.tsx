import { IconSymbol } from '@/elements/icon-symbol';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withTiming
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MARQUEE_TEXT = "TRAIN • GROW • CONNECT • LIFT • RUN • SWIM • CYCLE • ";

export default function LandingVariant() {
    const router = useRouter();
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const isDesktop = width >= 768;

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#000" />

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                {/* Header / Nav */}
                <View style={[styles.navbar, { paddingTop: Math.max(insets.top, 24) }]}>
                    <Text style={styles.logo}>GYM<Text style={styles.logoAccent}>SOCIAL</Text></Text>
                    <TouchableOpacity
                        style={styles.loginBtn}
                        onPress={() => router.push('/(auth)/login')}
                    >
                        <Text style={styles.loginText}>LOGIN</Text>
                    </TouchableOpacity>
                </View>

                {/* Hero Section */}
                <View style={[styles.heroSection, { minHeight: height * 0.8 }]}>
                    <View style={styles.heroContent}>
                        <AnimatedTitle delay={0} text="DEFINE" />
                        <AnimatedTitle delay={100} text="YOUR" />
                        <AnimatedTitle delay={200} text="LIMITS." />
                    </View>

                    <View style={styles.heroSubContainer}>
                        <Text style={styles.heroSubText}>
                            The digital ecosystem for the modern athlete. {'\n'}
                            Track. Analyze. Concur.
                        </Text>

                        <TouchableOpacity
                            style={styles.ctaButton}
                            onPress={() => router.push('/(auth)/onboarding')}
                        >
                            <Text style={styles.ctaText}>START NOW</Text>
                            <IconSymbol name="arrowshape.turn.up.right.fill" size={20} color="#000" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Marquee Section */}
                <View style={styles.marqueeContainer}>
                    <Marquee text={MARQUEE_TEXT} width={width} speed={10000} />
                </View>

                {/* Grid Features */}
                <View style={[styles.gridContainer, isDesktop ? styles.gridDesktop : styles.gridMobile]}>
                    <GridItem
                        title="01 / TRACKING"
                        desc="Precision analytics for every rep, set, and session."
                        icon="chart.bar.fill"
                    />
                    <GridItem
                        title="02 / COMMUNITY"
                        desc="Find your squad. Competition breeds excellence."
                        icon="person.2.fill"
                    />
                    <GridItem
                        title="03 / DISCOVERY"
                        desc="Locate premier facilities worldwide."
                        icon="mappin.and.ellipse"
                    />
                    <GridItem
                        title="04 / BOOKING"
                        desc="Seamless scheduling. Never miss a session."
                        icon="calendar"
                        isLast
                    />
                </View>

                {/* Footer Section */}
                <View style={styles.footer}>
                    <Text style={styles.footerBigText}>READY?</Text>
                    <TouchableOpacity
                        style={styles.footerBtn}
                        onPress={() => router.push('/(auth)/onboarding')}
                    >
                        <Text style={styles.footerBtnText}>JOIN THE PROJECT</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
}

function AnimatedTitle({ text, delay }: { text: string, delay: number }) {
    const opacity = useSharedValue(0);
    const translateY = useSharedValue(20);

    useEffect(() => {
        opacity.value = withDelay(delay, withTiming(1, { duration: 800, easing: Easing.out(Easing.exp) }));
        translateY.value = withDelay(delay, withTiming(0, { duration: 800, easing: Easing.out(Easing.exp) }));
    }, []);

    const style = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ translateY: translateY.value }]
    }));

    return (
        <Animated.Text style={[styles.heroTitle, style]}>{text}</Animated.Text>
    );
}

function Marquee({ text, width, speed }: { text: string, width: number, speed: number }) {
    const translateX = useSharedValue(0);

    useEffect(() => {
        translateX.value = withRepeat(
            withTiming(-width, { duration: speed, easing: Easing.linear }),
            -1,
            false
        );
    }, []);

    const style = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }]
    }));

    return (
        <View style={{ width, overflow: 'hidden' }}>
            <Animated.View style={[{ flexDirection: 'row', width: width * 3 }, style]}>
                <Text style={styles.marqueeText}>{text}</Text>
                <Text style={styles.marqueeText}>{text}</Text>
                <Text style={styles.marqueeText}>{text}</Text>
            </Animated.View>
        </View>
    );
}

function GridItem({ title, desc, icon, isLast }: any) {
    return (
        <Pressable
            style={({ pressed }) => [
                styles.gridItem,
                isLast && { borderBottomWidth: 1 },
                pressed && { backgroundColor: '#111' }
            ]}
        >
            <View style={styles.gridHeader}>
                <Text style={styles.gridTitle}>{title}</Text>
                <IconSymbol name={icon} size={20} color="#CCFF00" />
            </View>
            <Text style={styles.gridDesc}>{desc}</Text>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    navbar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    logo: {
        color: '#FFF',
        fontSize: 24,
        fontWeight: '900',
        letterSpacing: -1,
    },
    logoAccent: {
        color: '#CCFF00', // Neon Green
    },
    loginBtn: {
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderWidth: 1,
        borderColor: '#FFF',
        borderRadius: 4,
    },
    loginText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 12,
        letterSpacing: 1,
    },
    heroSection: {
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 60,
    },
    heroContent: {
        marginBottom: 40,
    },
    heroTitle: {
        color: '#FFF',
        fontSize: 72,
        fontWeight: '900',
        lineHeight: 72,
        letterSpacing: -2,
        textTransform: 'uppercase',
    },
    heroSubContainer: {
        gap: 32,
    },
    heroSubText: {
        color: '#888',
        fontSize: 18,
        lineHeight: 28,
        maxWidth: 400,
    },
    ctaButton: {
        backgroundColor: '#CCFF00',
        paddingVertical: 20,
        paddingHorizontal: 32,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        maxWidth: 200,
        borderRadius: 0,
    },
    ctaText: {
        color: '#000',
        fontWeight: '900',
        fontSize: 16,
        letterSpacing: 1,
    },
    marqueeContainer: {
        backgroundColor: '#CCFF00',
        paddingVertical: 12,
        marginBottom: 80,
    },
    marqueeText: {
        color: '#000',
        fontSize: 24,
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    gridContainer: {
        borderTopWidth: 1,
        borderTopColor: '#333',
    },
    gridDesktop: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    gridMobile: {
        flexDirection: 'column',
    },
    gridItem: {
        flex: 1,
        minWidth: 300,
        padding: 40,
        borderRightWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#333',
        minHeight: 250,
        justifyContent: 'space-between',
    },
    gridHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    gridTitle: {
        color: '#888',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 2,
    },
    gridDesc: {
        color: '#FFF',
        fontSize: 24,
        fontWeight: '500',
        lineHeight: 32,
    },
    footer: {
        padding: 40,
        alignItems: 'center',
        gap: 40,
        paddingVertical: 100,
    },
    footerBigText: {
        color: '#FFF',
        fontSize: 120,
        fontWeight: '900',
        letterSpacing: -5,
        opacity: 0.1,
    },
    footerBtn: {
        borderBottomWidth: 2,
        borderBottomColor: '#CCFF00',
        paddingBottom: 4,
    },
    footerBtnText: {
        color: '#FFF',
        fontSize: 24,
        fontWeight: 'bold',
        letterSpacing: 1,
    }
});
