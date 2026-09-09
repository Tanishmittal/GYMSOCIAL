import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface GymHeaderProps {
    imageUrl?: string;
    isOwner?: boolean;
    onShare?: () => void;
    onEdit?: () => void;
}

export function GymHeader({
    imageUrl,
    isOwner,
    onShare,
    onEdit,
}: GymHeaderProps) {
    const isDark = useColorScheme() === 'dark';
    const router = useRouter();
    const iconColor = '#FFFFFF';
    const backgroundColor = useThemeColor({}, 'background');
    const insets = useSafeAreaInsets();

    const hasCustomImage = !!imageUrl && imageUrl.trim().length > 0;

    return (
        <View style={styles.container}>
            {hasCustomImage ? (
                <Image
                    source={{ uri: imageUrl }}
                    style={styles.image}
                    contentFit="cover"
                    transition={300}
                />
            ) : (
                <LinearGradient
                    colors={
                        isDark
                            ? ['#1C1C20', '#141418', '#0D0D10']
                            : ['#EBEBF0', '#DFE1E6', '#CCD0D8']
                    }
                    style={styles.placeholderBanner}
                >
                    <View style={styles.watermarkWrapper}>
                        <IconSymbol
                            name="dumbbell.fill"
                            size={72}
                            color={isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.12)'}
                        />
                    </View>
                </LinearGradient>
            )}

            {/* Top dark overlay for icon visibility */}
            <LinearGradient
                colors={['rgba(0,0,0,0.6)', 'transparent']}
                style={styles.topGradient}
            />

            {/* Bottom smoky blend gradient */}
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.55)', isDark ? '#000000' : backgroundColor]}
                locations={[0, 0.5, 1]}
                style={styles.bottomGradient}
            />

            <View style={[styles.topBar, { top: Math.max(insets.top + 4, 16) }]}>
                {/* Left Side: Back Button */}
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.iconButton}
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <IconSymbol name="chevron.left" size={20} color={iconColor} />
                </TouchableOpacity>

                <View style={styles.spacer} />

                {/* Right Side: Action Icons */}
                <View style={styles.rightIcons}>
                    {isOwner && onEdit && (
                        <TouchableOpacity
                            onPress={onEdit}
                            style={styles.editButton}
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <IconSymbol name="pencil" size={15} color={iconColor} />
                            <ThemedText style={styles.editButtonText}>
                                Edit Gym Profile
                            </ThemedText>
                        </TouchableOpacity>
                    )}

                    {onShare && (
                        <TouchableOpacity
                            onPress={onShare}
                            style={styles.iconButton}
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <IconSymbol name="square.and.arrow.up" size={18} color={iconColor} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 290,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    placeholderBanner: {
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
    },
    watermarkWrapper: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    topGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 120,
    },
    bottomGradient: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 110,
    },
    topBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        zIndex: 10,
        maxWidth: 520,
        width: '100%',
        alignSelf: 'center',
    },
    spacer: {
        flex: 1,
    },
    rightIcons: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    editButton: {
        height: 40,
        paddingHorizontal: 14,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    editButtonText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '700',
    },
});

