import { Image, type ImageProps } from 'expo-image';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useAuth } from '@/services/auth-context';
import { supabase } from '@/services/client';
import { thumbnailPath } from '@/services/photo-path';

type Props = Pick<ImageProps, 'style' | 'accessibilityLabel' | 'onLoad' | 'onError'> & {
    source: { uri: string };
    thumbnail?: boolean;
    resizeMode?: 'contain' | 'cover';
};

const storage = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') + '/storage/v1/object/';
const chat = storage + 'sign/chat-media/';

export function MediaImage(props: Props) {
    const uri = props.source.uri;
    if (uri.startsWith(chat) && /[?&]token=/.test(uri)) {
        return <PrivatePhoto key={uri} {...props} />;
    }
    return <Photo key={uri} {...props} />;
}

function PrivatePhoto(props: Props) {
    const { user } = useAuth();
    if (!user) return null;
    const path = props.source.uri.slice(chat.length).split('?')[0];
    return <Photo {...props} key={user.id} privateKey={user.id + '/' + path} chatPath={path} />;
}

function Photo({ source, thumbnail, resizeMode, onError, privateKey, chatPath, style, ...props }:
    Props & { privateKey?: string; chatPath?: string }) {
    const full = source.uri;
    const preview = thumbnail && full.startsWith(storage + 'public/') ? thumbnailPath(full) : full;
    const [replacement, setReplacement] = useState<string>();
    const [failed, setFailed] = useState(false);
    const uri = replacement ?? preview;
    const retry = async () => {
        if (chatPath) {
            const { data } = await supabase.storage.from('chat-media').createSignedUrl(chatPath, 3600)
                .catch(() => ({ data: null }));
            if (!data?.signedUrl) return;
            setReplacement(data.signedUrl);
        }
        setFailed(false);
    };
    if (failed) return (
        <Pressable accessibilityRole="button" accessibilityLabel="Retry photo" onPress={retry}
            style={[style, { alignItems: 'center', justifyContent: 'center', backgroundColor: '#374151' }]}>
            <Text style={{ color: 'white' }}>Retry</Text>
        </Pressable>
    );
    return (
        <Image {...props} source={{ uri, cacheKey: privateKey }}
            cachePolicy={privateKey ? 'memory' : 'memory-disk'}
            recyclingKey={privateKey ?? uri} contentFit={resizeMode ?? 'cover'}
            style={[{ backgroundColor: 'rgba(128,128,128,0.10)' }, style]}
            onError={event => {
                if (!replacement && preview !== full) setReplacement(full);
                else if (onError) onError(event);
                else setFailed(true);
            }} />
    );
}
