import { IconSymbol } from '@/elements/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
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
    const router = useRouter();
    const iconColor = '#FFFFFF';
    const backgroundColor = useThemeColor({}, 'background');
    const primaryColor = useThemeColor({}, 'primary');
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
                    colors={['#e2dbdbff', '#e1dcdcff', '#555050ff']}
                    style={styles.placeholderBanner}
                >
                    <View style={styles.watermarkWrapper}>
                        <IconSymbol name="dumbbell.fill" size={72} color="rgba(18, 13, 13, 0.94)" />
                    </View>
                </LinearGradient>
            )}

            {/* Top dark overlay for icon visibility */}
            <LinearGradient
                colors={['rgba(0,0,0,0.5)', 'transparent']}
                style={styles.topGradient}
            />

            {/* Bottom smoky merge gradient */}
            <LinearGradient
                colors={['transparent', `${backgroundColor}99`, backgroundColor]}
                locations={[0, 0.6, 1]}
                style={styles.bottomGradient}
            />

            <View style={[styles.topBar, { top: Math.max(insets.top, 20) }]}>
                {/* Left Side: Back Button */}
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.iconButton}
                    activeOpacity={0.8}
                >
                    <IconSymbol name="chevron.left" size={22} color={iconColor} />
                </TouchableOpacity>

                <View style={styles.spacer} />

                {/* Right Side: Action Icons */}
                <View style={styles.rightIcons}>
                    {isOwner && onEdit && (
                        <TouchableOpacity
                            onPress={onEdit}
                            style={styles.iconButton}
                            activeOpacity={0.8}
                        >
                            <IconSymbol name="pencil" size={18} color={iconColor} />
                        </TouchableOpacity>
                    )}

                    {onShare && (
                        <TouchableOpacity
                            onPress={onShare}
                            style={styles.iconButton}
                            activeOpacity={0.8}
                        >
                            <IconSymbol name="square.and.arrow.up" size={20} color={iconColor} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 280,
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
        opacity: 0.8,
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
        height: 90,
    },
    topBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        zIndex: 10,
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
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
