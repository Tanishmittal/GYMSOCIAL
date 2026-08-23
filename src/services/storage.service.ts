import { supabase } from './client';

function dataURItoArrayBuffer(dataURI: string): ArrayBuffer {
    try {
        const base64 = dataURI.split(',')[1];
        const binaryString = typeof atob === 'function' ? atob(base64) : Buffer.from(base64, 'base64').toString('binary');
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    } catch {
        return new ArrayBuffer(0);
    }
}

export const StorageService = {
    async uploadImage(bucket: string, path: string, fileUri: string) {
        try {
            if (!fileUri) return { error: new Error('No image URI provided') };

            // Already a remote HTTPS public URL
            if (fileUri.startsWith('http://') || fileUri.startsWith('https://')) {
                return { data: fileUri, error: null };
            }

            const fileName = fileUri.split('/').pop() || 'image.jpg';
            const rawExt = fileName.split('.').pop()?.toLowerCase().split('?')[0] || 'jpg';
            const fileExt = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'mp4', 'mov'].includes(rawExt) ? rawExt : 'jpg';
            const fullPath = `${path}/${Date.now()}.${fileExt}`;
            const contentType = fileExt === 'png' ? 'image/png' : fileExt === 'mp4' ? 'video/mp4' : fileExt === 'mov' ? 'video/quicktime' : 'image/jpeg';

            let fileBody: ArrayBuffer;

            if (fileUri.startsWith('data:')) {
                fileBody = dataURItoArrayBuffer(fileUri);
            } else {
                const response = await fetch(fileUri);
                fileBody = await response.arrayBuffer();
            }

            const { error } = await supabase.storage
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
    },

    async deleteFile(bucket: string, fullPathOrUrl: string) {
        try {
            if (!fullPathOrUrl) return { error: null };
            let path = fullPathOrUrl;
            if (path.includes(`/storage/v1/object/public/${bucket}/`)) {
                path = path.split(`/storage/v1/object/public/${bucket}/`)[1];
            } else if (path.startsWith('http://') || path.startsWith('https://')) {
                // If it is an external URL not on this bucket, skip
                return { error: null };
            }
            if (!path) return { error: null };

            const { error } = await supabase.storage
                .from(bucket)
                .remove([path]);

            return { error };
        } catch (err: any) {
            console.error('StorageService.deleteFile catch error:', err);
            return { error: err };
        }
    }
};
