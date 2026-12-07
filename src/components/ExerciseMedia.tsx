import { useEvent } from 'expo';
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Platform } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { IconSymbol } from '@/elements/icon-symbol';
import { ThemedText } from '@/elements/themed-text';
import { resolveExerciseVideoUri } from '@/utils/exercise-video.util';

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
    showVideoError?: boolean;
}

export function isVideoUrl(url?: string | null): boolean {
    if (!url) return false;
    const lower = url.toLowerCase().split(/[?#]/, 1)[0];
    return lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov') || lower.includes('video-preview');
}

function NativeExerciseVideo({
    uri,
    contentFit,
    autoplay,
    loop,
    muted,
    posterUri,
    onError,
}: {
    uri: string;
    contentFit?: ImageContentFit;
    autoplay: boolean;
    loop: boolean;
    muted: boolean;
    posterUri?: string | null;
    onError?: () => void;
}) {
    const [hasFrame, setHasFrame] = useState(false);
    const player = useVideoPlayer(uri, (p) => {
        p.loop = loop;
        p.muted = muted;
        if (muted) {
            p.audioMixingMode = 'mixWithOthers';
        }
        if (autoplay) {
            p.play();
        }
    });

    const { status } = useEvent(player, 'statusChange', { status: player.status });
    useEffect(() => {
        if (status === 'error') onError?.();
    }, [status, onError]);

    return (
        <>
            <VideoView
                player={player}
                style={StyleSheet.absoluteFill}
                contentFit={contentFit === 'contain' ? 'contain' : 'cover'}
                nativeControls={false}
                surfaceType={Platform.OS === 'android' ? 'textureView' : undefined}
                onFirstFrameRender={() => setHasFrame(true)}
            />
            {!hasFrame && posterUri ? (
                <Image source={{ uri: posterUri }} style={StyleSheet.absoluteFill} contentFit={contentFit} />
            ) : null}
        </>
    );
}

function ExerciseMediaContent({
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
    showVideoError = false,
}: ExerciseMediaProps) {
    const [hasError, setHasError] = useState(false);
    const [hasImageError, setHasImageError] = useState(false);

    const isVideo = isVideoUrl(uri);
    const videoError = showVideoError && isVideo && hasError ? (
        <ThemedText style={styles.videoError} accessibilityLiveRegion="polite">
            Video unavailable
        </ThemedText>
    ) : null;
    const finalPoster = posterUri && !isVideoUrl(posterUri) ? posterUri : undefined;
    const imageUri = isVideo || hasError ? finalPoster : uri || finalPoster;

    if ((!uri && !finalPoster) || hasImageError || (hasError && !finalPoster)) {
        return (
            <View style={[styles.fallbackContainer, style, { backgroundColor: fallbackBgColor }]}>
                <IconSymbol name="dumbbell.fill" size={20} color={fallbackIconColor} />
                {videoError}
            </View>
        );
    }

    if (isVideo && uri && !hasError) {
        const videoUri = resolveExerciseVideoUri(uri, __DEV__);
        if (Platform.OS === 'web') {
            return (
                <View style={[styles.container, style]}>
                    <video
                        src={videoUri}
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
                    uri={videoUri}
                    contentFit={contentFit}
                    autoplay={autoplay}
                    loop={loop}
                    muted={muted}
                    posterUri={finalPoster}
                    onError={() => setHasError(true)}
                />
            </View>
        );
    }

    return (
        <View style={[styles.container, style]}>
            <Image
                source={{ uri: imageUri! }}
                style={StyleSheet.absoluteFill}
                contentFit={contentFit}
                transition={200}
                onError={() => {
                    if (!hasError && finalPoster && imageUri !== finalPoster) setHasError(true);
                    else setHasImageError(true);
                }}
            />
            {videoError}
        </View>
    );
}

export function ExerciseMedia(props: ExerciseMediaProps) {
    return <ExerciseMediaContent key={JSON.stringify([props.uri, props.posterUri])} {...props} />;
}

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
    videoError: {
        position: 'absolute',
        bottom: 10,
        alignSelf: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: '#1B1B1B',
        color: '#FFFFFF',
        fontSize: 12,
        lineHeight: 16,
    },
});

export default ExerciseMedia;
