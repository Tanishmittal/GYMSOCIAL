import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

interface WaterTrackerProps {
    glasses: number;
    onSetGlasses: (glasses: number) => void;
    goalMl: number;
}

export function WaterTracker({ glasses, onSetGlasses, goalMl }: WaterTrackerProps) {
    const currentMl = glasses * 1000;
    const progress = Math.min(Math.max(currentMl / goalMl, 0.1), 1); // min 10% for visual

    // Animation Values
    const liquidHeight = useSharedValue(0);
    const waveOffset = useSharedValue(0);

    const primaryColor = useThemeColor({}, 'primary');
    const accentColor = useThemeColor({}, 'accent');
    const cardBg = useThemeColor({}, 'card');

    useEffect(() => {
        liquidHeight.value = withSpring(progress * 100, { damping: 15, stiffness: 90 });
    }, [progress]);

    const liquidStyle = useAnimatedStyle(() => {
        return {
            height: `${liquidHeight.value}%`,
        };
    });

    const addWater = () => onSetGlasses(glasses + 0.25);
    const removeWater = () => onSetGlasses(Math.max(0, glasses - 0.25));

    return (
        <View style={styles.container}>
            <View style={styles.tankWrapper}>
                {/* Glass Tank */}
                <View style={[styles.tank, { borderColor: '#FFFFFF40' }]}>
                    {/* Liquid Fill */}
                    <Animated.View style={[styles.liquidBase, liquidStyle]}>
                        <LinearGradient
                            colors={['#2E90FA', '#1570EF']}
                            style={styles.liquidGradient}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 0, y: 1 }}
                        />
                        {/* Surface highlight */}
                        <View style={styles.surfaceLine} />
                    </Animated.View>

                    {/* Measurement Lines */}
                    <View style={styles.measurements}>
                        <View style={styles.measureLine} />
                        <View style={styles.measureLine} />
                        <View style={styles.measureLine} />
                    </View>

                    {/* Label inside tank */}
                    <View style={styles.tankLabel}>
                        <IconSymbol name="drop.fill" size={24} color="#FFF" />
                        <ThemedText style={styles.mlText}>{Math.round(currentMl)}ml</ThemedText>
                        <ThemedText style={styles.percentText}>{Math.round((currentMl / goalMl) * 100)}%</ThemedText>
                    </View>
                </View>

                {/* Controls */}
                <View style={styles.controls}>
                    <Pressable onPress={removeWater} style={[styles.controlBtn, { backgroundColor: cardBg }]}>
                        <IconSymbol name="minus" size={20} color={primaryColor} />
                    </Pressable>
                    <Pressable onPress={addWater} style={[styles.controlBtn, { backgroundColor: primaryColor }]}>
                        <IconSymbol name="plus" size={24} color="#FFF" />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        alignItems: 'center',
    },
    tankWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
    },
    tank: {
        width: 100,
        height: 140,
        borderRadius: 24,
        borderWidth: 2,
        backgroundColor: 'rgba(255,255,255,0.05)',
        overflow: 'hidden',
        position: 'relative',
        justifyContent: 'flex-end',
    },
    liquidBase: {
        width: '100%',
        position: 'absolute',
        bottom: 0,
    },
    liquidGradient: {
        width: '100%',
        height: '100%',
    },
    surfaceLine: {
        position: 'absolute',
        top: 0,
        width: '100%',
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.4)',
    },
    measurements: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 20,
        justifyContent: 'space-evenly',
        paddingVertical: 20,
        zIndex: 2,
    },
    measureLine: {
        width: 12,
        height: 2,
        backgroundColor: 'rgba(255,255,255,0.3)',
        alignSelf: 'flex-end',
        marginRight: 6,
    },
    tankLabel: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
    },
    mlText: {
        fontSize: 16,
        fontWeight: '900',
        color: '#FFF',
        marginTop: 4,
    },
    percentText: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.8)',
    },
    controls: {
        gap: 16,
    },
    controlBtn: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
});
