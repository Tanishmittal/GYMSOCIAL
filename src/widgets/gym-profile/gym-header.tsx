import { IconSymbol } from '@/elements/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface GymHeaderProps {
    imageUrl: string;
}

export function GymHeader({ imageUrl }: GymHeaderProps) {
    const router = useRouter();
    const iconColor = '#FFFFFF';
    const backgroundColor = useThemeColor({}, 'background');
    const insets = useSafeAreaInsets();

    return (
        <View style={styles.container}>
            <Image
                source={{ uri: imageUrl }}
                style={styles.image}
                contentFit="cover"
                transition={300}
            />

            {/* Top dark overlay for icon visibility */}
            <LinearGradient
                colors={['rgba(0,0,0,0.4)', 'transparent']}
                style={styles.topGradient}
            />

            {/* Bottom smoky merge gradient - enhanced for depth */}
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
                >
                    <IconSymbol name="chevron.left" size={24} color={iconColor} />
                </TouchableOpacity>

                {/* Spacer to push right icons to the edge */}
                <View style={styles.spacer} />

                {/* Right Side: Action Icons */}
                <View style={styles.rightIcons}>
                    <TouchableOpacity style={styles.iconButton}>
                        <IconSymbol name="heart" size={24} color={iconColor} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.iconButton}>
                        <IconSymbol name="square.and.arrow.up" size={24} color={iconColor} />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        height: 300,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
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
        height: 80,
    },
    topBar: {
        position: 'absolute',
        top: 20,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        zIndex: 10,
    },
    spacer: {
        flex: 1,
    },
    rightIcons: {
        flexDirection: 'row',
        gap: 15,
        alignItems: 'center',
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
