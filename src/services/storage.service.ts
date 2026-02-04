import { Platform } from 'react-native';
import { supabase } from './client';

export const StorageService = {
    async uploadImage(bucket: string, path: string, fileUri: string) {
        try {
            const fileName = fileUri.split('/').pop() || 'image.jpg';
            const fileExt = fileName.split('.').pop()?.toLowerCase() || 'jpg';
            const fullPath = `${path}/${Date.now()}.${fileExt}`;
            const contentType = `image/${fileExt === 'jpg' || fileExt === 'jpeg' ? 'jpeg' : fileExt}`;

            // FormData is the most reliable way to upload files in React Native / Expo
            // But on Web, we need to convert the URI to a Blob
            let fileBody: any;

            if (Platform.OS === 'web') {
                const response = await fetch(fileUri);
                fileBody = await response.blob();
            } else {
                const formData = new FormData();
                formData.append('file', {
                    uri: fileUri,
                    name: fileName,
                    type: contentType,
                } as any);
                fileBody = formData;
            }

            const { data, error } = await supabase.storage
                .from(bucket)
                .upload(fullPath, fileBody, {
                    contentType,
                    upsert: false
                });

            if (error) {
                console.error('Supabase Storage Upload Error:', error);
                return { error };
            }

            const { data: { publicUrl } } = supabase.storage
                .from(bucket)
                .getPublicUrl(fullPath);

            return { data: publicUrl, error: null };
        } catch (err: any) {
            console.error('StorageService.uploadImage catch error:', err);
            return { error: err };
        }
    }
};
