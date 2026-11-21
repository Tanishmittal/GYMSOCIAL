import React, { useState } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { IconSymbol } from '@/elements/icon-symbol';

interface ExerciseMediaProps {
    uri?: string | null;
    posterUri?: string | null;
    style?: StyleProp<ViewStyle>;
    contentFit?: ImageContentFit;
    resizeMode?: any;
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    fallbackIconColor?: string;
    fallbackBgColor?: string;
}

export function isVideoUrl(url?: string | null): boolean {
    if (!url) return false;
    const lower = url.toLowerCase();
    return lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov') || lower.includes('video-preview');
}

function NativeExerciseVideo({
    uri,
    contentFit,
    autoplay,
    loop,
    muted,
}: {
    uri: string;
    contentFit?: ImageContentFit;
    autoplay: boolean;
    loop: boolean;
    muted: boolean;
}) {
    const player = useVideoPlayer(uri, (p) => {
        p.loop = loop;
        p.muted = muted;
        if (autoplay) {
            p.play();
        }
    });

    return (
        <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit={contentFit === 'contain' ? 'contain' : 'cover'}
            nativeControls={false}
        />
    );
}

export const ExerciseMedia: React.FC<ExerciseMediaProps> = ({
    uri,
    posterUri,
    style,
    contentFit = 'cover',
    resizeMode,
    autoplay = true,
    loop = true,
    muted = true,
    fallbackIconColor = '#00E676',
    fallbackBgColor = 'rgba(0, 230, 118, 0.12)',
}) => {
    const [hasError, setHasError] = useState(false);

    const isVideo = isVideoUrl(uri);
    const finalPoster = posterUri || (isVideo ? undefined : uri);

    if ((!uri && !finalPoster) || hasError) {
        return (
            <View style={[styles.fallbackContainer, style, { backgroundColor: fallbackBgColor }]}>
                <IconSymbol name="dumbbell.fill" size={20} color={fallbackIconColor} />
            </View>
        );
    }

    if (isVideo && uri) {
        if (Platform.OS === 'web') {
            return (
                <View style={[styles.container, style]}>
                    <video
                        src={uri}
                        poster={finalPoster || undefined}
                        autoPlay={autoplay}
                        loop={loop}
                        muted={muted}
                        playsInline
                        style={{
                            width: '100%',
                            height: '100%',
                            objectFit: contentFit === 'contain' ? 'contain' : 'cover',
                            border: 'none',
                            outline: 'none',
                            display: 'block',
                            backgroundColor: 'transparent',
                        } as any}
                        onError={() => setHasError(true)}
                    />
                </View>
            );
        }

        return (
            <View style={[styles.container, style]}>
                <NativeExerciseVideo
                    uri={uri}
                    contentFit={contentFit}
                    autoplay={autoplay}
                    loop={loop}
                    muted={muted}
                />
            </View>
        );
    }

    const imageUri = uri || finalPoster;
    return (
        <View style={[styles.container, style]}>
            <Image
                source={{ uri: imageUri! }}
                style={StyleSheet.absoluteFill}
                contentFit={contentFit}
                transition={200}
                onError={() => setHasError(true)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        position: 'relative',
    },
    fallbackContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
});

export default ExerciseMedia;
