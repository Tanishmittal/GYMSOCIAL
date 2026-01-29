import { supabase } from './client';

export const StorageService = {
    async uploadImage(bucket: string, path: string, fileUri: string) {
        try {
            // On React Native, we need to convert the URI to a Blob or use FormData
            const fileName = fileUri.split('/').pop() || 'image.jpg';
            const fileExt = fileName.split('.').pop();
            const fullPath = `${path}/${Date.now()}.${fileExt}`;

            const formData = new FormData();
            formData.append('file', {
                uri: fileUri,
                name: fileName,
                type: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`
            } as any);

            const { data, error } = await supabase.storage
                .from(bucket)
                .upload(fullPath, formData);

            if (error) return { error };

            const { data: { publicUrl } } = supabase.storage
                .from(bucket)
                .getPublicUrl(fullPath);

            return { data: publicUrl, error: null };
        } catch (err: any) {
            return { error: err };
        }
    }
};
